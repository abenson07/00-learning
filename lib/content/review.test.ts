import { describe, expect, it } from "vitest";

import { buildConfig } from "@/lib/config/registry";
import { createMemoryStore } from "@/lib/db/memory-store";
import { createFakeAI } from "@/lib/services/ai/fake";
import { fakeSpeech } from "@/lib/services/speech";
import { buildSeed } from "@/supabase/seed";
import { draftFromArticle, draftFromLesson, fingerprint, lessonContent, saveDraft, StaleDraft } from "./drafts";
import { addComment, approve, blockAt, notesFor, publishBatch, regenerate } from "./review";

const now = new Date("2026-06-01T00:00:00Z");
const config = buildConfig([]);
const items = (store: ReturnType<typeof createMemoryStore>, batch: string) => store.find("content_batch_items", { where: { batch_id: batch }, orderBy: "position" });

describe("drafts", () => {
  it("leaves the live version alone, keeps step ids, and warns on a stale save", async () => {
    const store = createMemoryStore(buildSeed(now));
    const batch = await draftFromLesson(store, "movie-tracker", "lesson-01", "admin", now);
    const [item] = await items(store, batch.id);
    const draft = lessonContent(item.draft_content);
    const seen = fingerprint(item.draft_content);
    await saveDraft(store, item.id, { ...draft, steps: draft.steps.slice(1) }, seen);
    expect(lessonContent((await items(store, batch.id))[0].draft_content).steps[0].id).toBe(draft.steps[1].id);
    expect((await store.find("lesson_plans", { where: { slug: "movie-tracker" } }))[0].content.lessons[0].steps).toHaveLength(draft.steps.length);
    await expect(saveDraft(store, item.id, draft, seen)).rejects.toThrow(StaleDraft);
  });
});

describe("review", () => {
  it("applies batch notes except to excluded items, including later ones", () => {
    const note = { id: "n", scope: "batch", item_id: null, exceptions: ["a"], round_resolved: null } as never;
    expect([notesFor([note], "a"), notesFor([note], "b"), notesFor([note], "added-later")].map((n) => n.length)).toEqual([0, 1, 1]);
  });
  it("pins a listening note to the block playing", () => {
    expect(blockAt([{ blockId: "a", seconds: 2 }, { blockId: "b", seconds: 3 }], 2.5)).toBe("b");
  });
  it("rewrites only noted items, and keeps notes open when it fails", async () => {
    const store = createMemoryStore(buildSeed(now));
    const batch = await draftFromArticle(store, 1, "admin", now);
    const [item] = await items(store, batch.id);
    await store.update("content_batch_items", { id: item.id }, { state: "in_review" });
    await addComment(store, batch.id, { scope: "item", item_id: item.id, body: "shorter" }, now);
    const down = { ...createFakeAI(), draftContent: () => Promise.reject(new Error("down")) };
    await expect(regenerate(store, down, config, batch.id, "admin", now)).rejects.toThrow();
    expect((await items(store, batch.id))[0].state).toBe("in_review");
    expect((await store.find("review_comments", { where: { batch_id: batch.id } }))[0].round_resolved).toBeNull();
    await regenerate(store, createFakeAI(), config, batch.id, "admin", now);
    expect((await store.find("review_comments", { where: { batch_id: batch.id } }))[0].round_resolved).toBe(1);
    expect((await items(store, batch.id))[0].previous_content).toEqual(item.draft_content);
  });
  it("blocks publishing until everything is approved, then learners see it", async () => {
    const store = createMemoryStore(buildSeed(now));
    const batch = await draftFromLesson(store, "movie-tracker", "lesson-01", "admin", now);
    const [item] = await items(store, batch.id);
    await saveDraft(store, item.id, { ...item.draft_content, title: "New title" }, fingerprint(item.draft_content));
    await expect(publishBatch(store, fakeSpeech, batch.id, now)).rejects.toThrow("New title");
    expect(await approve(store, batch.id)).toEqual([]);
    await publishBatch(store, fakeSpeech, batch.id, now);
    const [track] = await store.find("tracks", { where: { slug: "movie-tracker" } });
    const [version] = await store.find("lesson_plan_versions", { where: { id: track.published_version_id! } });
    expect(version.content.lessons[0].title).toBe("New title");
    expect(version.content.lessons).toHaveLength(7);
  });
});
