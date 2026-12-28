/** Ready-made situations to look at. Each takes a fresh seed to a known end state. */
import { sweepLapsed } from "@/lib/access/lapse";
import { addDays } from "@/lib/clock";
import { buildConfig } from "@/lib/config/registry";
import { publishArticle } from "@/lib/content/publish";
import { findOne, insertOne, type Store } from "@/lib/db/store";
import { checkGuide } from "@/lib/guides/check";
import { fakeGuidance } from "@/lib/services/guidance";
import { fakeSpeech } from "@/lib/services/speech";
import { personaId } from "@/supabase/seed/learners";

export const SCENARIOS: Record<string, (store: Store, now: Date) => Promise<void>> = {
  async lapse(store, now) {
    const where = { user_id: personaId("midway") };
    await store.update("track_enrollments", where, { expires_at: addDays(now, -1).toISOString() });
    await sweepLapsed(store, now, personaId("midway"));
  },
  async "guide-change"(store, now) {
    const [guide] = await store.find("guides", { limit: 1 });
    await checkGuide(store, fakeGuidance({ [guide.watched_urls[0]]: "Stand-in text: the buttons have moved." }), guide, now);
  },
  async "publish-update"(store, now) {
    const article = (await findOne(store, "article", { slug: "DATA-101" }))!;
    await publishArticle(store, fakeSpeech, article.id, {
      title: article.article_name, summary: article.summary ?? "", body: `${article.body_md}\n\nStand-in text: a new paragraph.`,
      changeSummary: "Stand-in text: added an example.", tellReaders: true,
    }, now);
  },
  async throttle(store, now) {
    const cap = buildConfig(await store.find("system_config")).readerCapUsdPer5Hours;
    await store.insert("ai_usage_events", [{ user_id: personaId("throttled"), purpose: "ask", model: "fake", cost_microusd: Math.ceil(cap * 1e6), pending: false, at: now.toISOString() }]);
  },
  async "idea-ready"(store, now) {
    await insertOne(store, "idea_projects", { user_id: personaId("new"), description: "Stand-in text: a plant care reminder app.", state: "ready", created_at: now.toISOString(), updated_at: now.toISOString() });
  },
  async "ab-sample"(store, now) {
    const article = (await findOne(store, "article", { slug: "DATA-102" }))!;
    const [a] = await store.find("article_versions", { where: { article_id: article.id }, orderBy: "number" });
    const b = await publishArticle(store, fakeSpeech, article.id, { title: a.title, summary: a.summary, body: `${a.body_md}\n\nStand-in text: version B.` }, now);
    await insertOne(store, "ab_tests", { article_id: article.id, version_a_id: a.id, version_b_id: b.id, started_at: now.toISOString() });
  },
};

export async function setClockOffset(store: Store, offsetMs: number) {
  await store.upsert("system_config", [{ key: "simulatedClockOffsetMs", value: offsetMs }], ["key"]);
}

/** "+7d" or "-12h" as milliseconds. */
export function parseOffset(text: string): number {
  const match = /^([+-])(\d+)([dh])$/.exec(text);
  if (!match) throw new Error("Use an offset like +7d or -12h.");
  return (match[1] === "-" ? -1 : 1) * Number(match[2]) * (match[3] === "d" ? 86_400_000 : 3_600_000);
}
