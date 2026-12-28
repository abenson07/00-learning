import { describe, expect, it } from "vitest";

import { createMemoryStore } from "@/lib/db/memory-store";
import { fakeSpeech } from "@/lib/services/speech";
import { buildSeed } from "@/supabase/seed";
import { publishArticle, publishCourse, rollbackArticle } from "./publish";

const now = new Date("2026-06-01T00:00:00Z");
const draft = { title: "T", summary: "s", body: "First paragraph here.\n\nSecond one." };

describe("publishing", () => {
  it("makes a new version with audio and keeps block ids", async () => {
    const store = createMemoryStore(buildSeed(now));
    const a = await publishArticle(store, fakeSpeech, 1, draft, now);
    const b = await publishArticle(store, fakeSpeech, 1, { ...draft, body: `${draft.body}\n\nThird.` }, now);
    expect(b.blocks.slice(0, 2).map((x) => x.id)).toEqual(a.blocks.map((x) => x.id));
    expect(await store.find("audio_clips", { where: { article_version_id: b.id } })).toHaveLength(3);
    expect((await store.find("article_versions", { where: { id: a.id } }))[0].state).toBe("superseded");
    const back = await rollbackArticle(store, fakeSpeech, 1, a.id, now);
    expect([back.number, back.body_md]).toEqual([b.number + 1, a.body_md]);
  });
  it("carries quizzes to a new course version", async () => {
    const store = createMemoryStore(buildSeed(now));
    const [plan] = await store.find("lesson_plans", { where: { slug: "movie-tracker" } });
    const version = await publishCourse(store, "movie-tracker", plan.content, now);
    const quizzes = await store.find("quizzes", { where: { lesson_plan_version_id: version.id } });
    expect(quizzes).toHaveLength(7);
    expect(await store.find("quiz_questions", { where: { quiz_id: quizzes[0].id } })).toHaveLength(4);
  });
});
