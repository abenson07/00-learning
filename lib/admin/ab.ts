/** Two versions of an article, split half and half. A learner keeps the one they got. */
import { createHash } from "node:crypto";

import { addDays } from "@/lib/clock";
import { findOne, insertOne, updateOne, type Store } from "@/lib/db/store";
import type { Config } from "@/lib/config/registry";
import { publishArticle } from "@/lib/content/publish";
import type { SpeechService } from "@/lib/services/speech";

export const pickVariant = (userId: string, testId: string): "A" | "B" => (createHash("sha256").update(`${testId}:${userId}`).digest()[0] % 2 ? "B" : "A");

export const openTest = (store: Store, articleId: number) => findOne(store, "ab_tests", { article_id: articleId, ended_at: null });

/** The version this reader gets while a test runs, or null to use the published one. */
export async function variantVersion(store: Store, userId: string, articleId: number, enabled: boolean, now: Date): Promise<string | null> {
  if (!enabled) return null;
  const test = await openTest(store, articleId);
  if (!test) return null;
  const key = `ab:${articleId}`;
  const flag = await findOne(store, "user_flags", { user_id: userId, key });
  const variant = flag ? (flag.value as "A" | "B") : pickVariant(userId, test.id);
  if (!flag) await store.upsert("user_flags", [{ user_id: userId, key, value: variant, source: "abTest", set_at: now.toISOString() }], ["user_id", "key"]);
  return variant === "B" ? test.version_b_id : test.version_a_id;
}

export async function recentReaders(store: Store, articleId: number, now: Date) {
  const events = await store.find("reader_events", { where: { article_id: articleId, event: "article_opened" } });
  const since = addDays(now, -30).toISOString();
  return new Set(events.filter((e) => e.at >= since).map((e) => e.user_id)).size;
}

export async function startTest(store: Store, config: Config, articleId: number, versionBId: string, now: Date) {
  const article = await findOne(store, "article", { id: articleId });
  const b = await findOne(store, "article_versions", { id: versionBId, article_id: articleId });
  if (!article?.current_version_id || !b || b.id === article.current_version_id) throw new Error("Pick a second version to test.");
  if (await openTest(store, articleId)) throw new Error("A test is already running.");
  const need = config.abMinReadersPerVersion * 2;
  const have = await recentReaders(store, articleId, now);
  if (have < need) throw new Error(`Needs ${need} readers in the last 30 days; it has ${have}.`);
  return insertOne(store, "ab_tests", { article_id: articleId, version_a_id: article.current_version_id, version_b_id: b.id, started_at: now.toISOString() });
}

export async function results(store: Store, config: Config, testId: string) {
  const test = (await findOne(store, "ab_tests", { id: testId }))!;
  const flags = await store.find("user_flags", { where: { key: `ab:${test.article_id}` } });
  const threads = await store.find("ai_threads", { where: { article_id: test.article_id } });
  const messages = threads.length ? await store.find("ai_messages", { where: { thread_id: threads.map((t) => t.id), role: "user" } }) : [];
  const side = (variant: "A" | "B") => {
    const readers = new Set(flags.filter((f) => f.value === variant).map((f) => f.user_id));
    const questions = messages.filter((m) => m.created_at >= test.started_at && readers.has(threads.find((t) => t.id === m.thread_id)!.user_id)).length;
    return { readers: readers.size, perReader: readers.size ? Math.round((questions / readers.size) * 100) / 100 : null, enough: readers.size >= config.abMinReadersPerVersion };
  };
  return { test, A: side("A"), B: side("B") };
}

/** The winner becomes the published version for everyone. */
export async function endTest(store: Store, speech: SpeechService, testId: string, winner: "A" | "B", now: Date) {
  const test = await findOne(store, "ab_tests", { id: testId, ended_at: null });
  if (!test) throw new Error("That test isn't running.");
  const version = (await findOne(store, "article_versions", { id: winner === "A" ? test.version_a_id : test.version_b_id }))!;
  const article = (await findOne(store, "article", { id: test.article_id }))!;
  if (article.current_version_id !== version.id) {
    await publishArticle(store, speech, article.id, { title: version.title, summary: version.summary, body: version.body_md, source: "ab winner" }, now);
  }
  await updateOne(store, "ab_tests", { id: testId }, { ended_at: now.toISOString(), winner });
  await store.remove("user_flags", { key: `ab:${test.article_id}` });
}
