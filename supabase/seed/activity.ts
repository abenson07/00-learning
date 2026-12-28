import { addDays } from "@/lib/clock";
import type { MemoryData } from "@/lib/db/memory-store";
import type { Row } from "@/lib/db/types";
import { blockPlainText } from "@/lib/reader/blocks";
import { STAND_IN, uid } from "./ids";
import { questionTypes } from "./content/lists";
import { personaId } from "./learners";

/** Reader activity: one article passes the A/B reader minimum for both versions, another does not. */
export function buildActivity(now: Date, content: MemoryData): MemoryData {
  const at = (days: number) => addDays(now, days).toISOString();
  const bySlug = (slug: string) => content.article!.find((a) => a.slug === slug)!;
  const versionOf = (slug: string) => content.article_versions!.filter((v) => v.article_id === bySlug(slug).id).at(-1)!;
  const out = {
    highlights: [] as Row<"highlights">[],
    notes: [] as Row<"notes">[],
    ai_threads: [] as Row<"ai_threads">[],
    ai_messages: [] as Row<"ai_messages">[],
    reader_events: [] as Row<"reader_events">[],
    ai_usage_events: [] as Row<"ai_usage_events">[],
    article_reads: [] as Row<"article_reads">[],
    user_flags: [] as Row<"user_flags">[],
    article_versions: [] as Row<"article_versions">[],
    ab_tests: [] as Row<"ab_tests">[],
  };

  const event = (user: string, slug: string, name: Row<"reader_events">["event"], daysAgo: number, details: Record<string, unknown> = {}, n = 0) => {
    const v = versionOf(slug);
    out.reader_events.push({ id: uid(`ev-${user}-${slug}-${name}-${n}`), user_id: user, article_id: v.article_id, version_id: v.id, block_id: null, event: name, details, at: at(-daysAgo) });
  };

  const abTest = (slug: string, readers: number, offset: number) => {
    const a = versionOf(slug);
    const b: Row<"article_versions"> = { ...a, id: uid(`ab-b-${slug}`), number: a.number + 1, body_md: `${a.body_md}\n\n${STAND_IN}: a rewritten closing paragraph.`, state: "superseded", change_summary: null, tell_readers: false, source: "ab", published_at: at(-20) };
    out.article_versions.push(b);
    out.ab_tests.push({ id: uid(`abtest-${slug}`), article_id: a.article_id, version_a_id: a.id, version_b_id: b.id, started_at: at(-20), ended_at: null, winner: null });
    for (let i = 0; i < readers; i++) {
      const user = personaId(`learner-${((i + offset) % 62) + 1}`);
      const version = i % 2 ? "B" : "A";
      out.user_flags.push({ id: uid(`abflag-${slug}-${user}`), user_id: user, key: `ab:${a.article_id}`, value: version, source: "abTest", expires_at: null, set_by: null, set_at: at(-19) });
      event(user, slug, "article_opened", 1 + (i % 18), { from: "lesson" });
      if (i % (version === "A" ? 3 : 6) === 0) event(user, slug, "ask_sent", 1 + (i % 18), { question: `${STAND_IN}: what does this part mean?`, type: questionTypes[0].name, tokens: 420, model: "fake", throttled: false });
      if (i % 2 === 0) event(user, slug, "read_marked", 1 + (i % 18), { version: a.number });
    }
  };
  abTest("MIND-101", 62, 0);
  abTest("WEB-101", 14, 3);

  const reader = personaId("midway");
  const slug = "MIND-102";
  const v = versionOf(slug);
  const block = v.blocks.find((x) => x.type === "paragraph")!;
  const quote = blockPlainText(block).slice(0, 48);
  const highlightId = uid("hl-midway");
  out.highlights.push({ id: highlightId, user_id: reader, article_id: v.article_id, version_id: v.id, block_id: block.id, end_block_id: block.id, start_offset: 0, end_offset: quote.length, quote, detached: false, created_at: at(-3) });
  out.notes.push({ id: uid("note-midway"), user_id: reader, article_id: v.article_id, highlight_id: highlightId, body: "Come back to this before lesson 4.", created_at: at(-3), updated_at: at(-3) });
  const threadId = uid("thread-midway");
  out.ai_threads.push({ id: threadId, user_id: reader, article_id: v.article_id, kind: "ask", highlight_id: highlightId, quote, created_at: at(-3) });
  out.ai_messages.push(
    { id: uid("msg-midway-1"), thread_id: threadId, role: "user", content: "Can you say this more simply?", model: null, tokens_in: null, tokens_out: null, throttled: false, question_type: questionTypes[0].name, created_at: at(-3) },
    { id: uid("msg-midway-2"), thread_id: threadId, role: "assistant", content: `${STAND_IN}: in plain words, this part of the article says the same thing with fewer steps.`, model: "fake", tokens_in: 380, tokens_out: 60, throttled: false, question_type: null, created_at: at(-3) },
  );
  event(reader, slug, "highlight_created", 3, { length: quote.length });
  event(reader, slug, "note_created", 3, { on: "highlight" });
  event(reader, slug, "ask_sent", 3, { question: "Can you say this more simply?", type: questionTypes[0].name, tokens: 440, model: "fake", throttled: false });
  out.article_reads.push({ user_id: reader, article_id: v.article_id, version_id: v.id, read_at: at(-3) });

  // Read the first Postgres version, so the update shows as changed.
  const postgres = content.article_versions!.filter((x) => x.article_id === bySlug("postgres-concepts").id);
  for (const key of ["midway", "completed"]) {
    out.article_reads.push({ user_id: personaId(key), article_id: postgres[0].article_id, version_id: postgres[0].id, read_at: at(-40) });
  }

  // Theo has used more than the 5 hour cap.
  for (let i = 0; i < 6; i++) {
    out.ai_usage_events.push({ id: uid(`usage-theo-${i}`), user_id: personaId("throttled"), purpose: "reader", model: "fake", tokens_in: 90_000, tokens_out: 30_000, cost_microusd: 18_000, project_id: null, pending: false, at: new Date(now.getTime() - (i + 1) * 20 * 60 * 1000).toISOString() });
  }
  return out;
}
