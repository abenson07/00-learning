/** One question to the reader AI: checks, cap, call, records. */
import { findOne, insertOne } from "@/lib/db/store";
import type { Signed } from "@/lib/server/context";
import { getAI } from "@/lib/services/ai";
import type { AIService } from "@/lib/services/ai/types";
import { recordUsage } from "@/lib/services/ai/usage";
import { loadArticle } from "./article";
import { blockPlainText } from "./blocks";
import { logReaderEvent } from "./events";
import { buildReaderPrompt } from "./prompt";
import { decide, READER_PURPOSES } from "./throttle";

export class AskError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export type AskInput = { slug: string; kind: "ask" | "chat"; question: string; quote?: string | null; highlightId?: string | null; threadId?: string | null };
export type Prepared = Awaited<ReturnType<typeof prepareAsk>>;

/** Everything that can refuse happens here, before any answer starts. */
export async function prepareAsk(context: Signed, input: AskInput) {
  const { store, viewer, flags, clock, config } = context;
  if (flags[input.kind === "ask" ? "highlightAsk" : "articleChat"] !== true) throw new AskError("That isn't available.", 404);
  const article = await loadArticle(context, input.slug);
  if (article.kind === "missing") throw new AskError("No such article.", 404);
  if (article.kind === "locked") throw new AskError("That article isn't open yet.", 403);
  const question = input.question.trim().slice(0, 2000);
  if (!question) throw new AskError("Type a question first.", 400);

  const where = { user_id: viewer.id, article_id: article.id, kind: input.kind };
  const thread =
    (input.threadId ? await findOne(store, "ai_threads", { ...where, id: input.threadId }) : input.kind === "chat" ? await findOne(store, "ai_threads", where) : null) ??
    (await insertOne(store, "ai_threads", { ...where, highlight_id: input.highlightId ?? null, quote: input.quote?.slice(0, 2000) || null, created_at: clock.now().toISOString() }));
  const history = await store.find("ai_messages", { where: { thread_id: thread.id }, orderBy: "created_at" });

  const version = (await findOne(store, "article_versions", { id: article.versionId }))!;
  const visible = new Set(article.blocks.map((b) => b.id));
  const instructions = (await findOne(store, "admin_texts", { key: "reader_ai" }))?.body ?? "";
  const quote = input.quote || thread.quote;
  const prompt = buildReaderPrompt({
    instructions,
    title: article.title,
    blocks: version.blocks.filter((b) => visible.has(b.id)).map(blockPlainText),
    quote,
    turns: [...history.map((m) => ({ role: m.role, content: m.content })), { role: "user" as const, content: question }],
  });

  // Reserve the estimated cost first, so questions asked at the same moment see each other.
  const estimate = Math.round((prompt.system.length / 4) * config.modelPriceInPerMillionUsd + 600 * config.modelPriceOutPerMillionUsd);
  const reservation = await insertOne(store, "ai_usage_events", { user_id: viewer.id, purpose: input.kind, model: config.readerAiModel, cost_microusd: estimate, pending: true, at: clock.now().toISOString() });
  const all = await store.find("ai_usage_events", { where: { user_id: viewer.id, purpose: READER_PURPOSES }, orderBy: "at" });
  const decision = decide(all.slice(0, all.findIndex((e) => e.id === reservation.id)), clock.now(), config, flags.aiThrottle === true);
  if (!decision.allowed) {
    await store.remove("ai_usage_events", { id: reservation.id });
    const minutes = Math.max(1, Math.ceil((decision.nextAt!.getTime() - clock.now().getTime()) / 60_000));
    throw new AskError(`You've asked a lot lately, so answers are slowed. Try again in ${minutes} minutes.`, 429);
  }

  // Keep the question even if the answer fails.
  const last = history.at(-1);
  const asked = last?.role === "user" && last.content === question
    ? last
    : await insertOne(store, "ai_messages", { thread_id: thread.id, role: "user", content: question, throttled: decision.throttled, created_at: clock.now().toISOString() });
  await logReaderEvent(store, { user_id: viewer.id, article_id: article.id, version_id: article.versionId, event: input.kind === "ask" ? "ask_sent" : "chat_sent", details: { length: question.length } }, clock.now());
  return { thread, prompt, reservation, asked, throttled: decision.throttled, kind: input.kind };
}

export async function answerAsk(context: Signed, prepared: Prepared, onDelta?: (text: string) => void, ai: AIService = getAI(context.config)) {
  const { store, viewer, config, clock } = context;
  const request = { ...prepared.prompt, onDelta };
  try {
    const reply = await (prepared.kind === "ask" ? ai.answerQuestion(request) : ai.chat(request));
    await recordUsage(store, config, reply, { userId: viewer.id, purpose: prepared.kind, now: clock.now() }, prepared.reservation.id);
    await store.insert("ai_messages", [{ thread_id: prepared.thread.id, role: "assistant", content: reply.output, model: reply.model, tokens_in: reply.tokensIn, tokens_out: reply.tokensOut, throttled: prepared.throttled, created_at: new Date(clock.now().getTime() + 1).toISOString() }]);
    return reply.output;
  } catch (error) {
    await store.remove("ai_usage_events", { id: prepared.reservation.id });
    throw error;
  }
}
