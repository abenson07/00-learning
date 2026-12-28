import { describe, expect, it } from "vitest";

import { buildConfig } from "@/lib/config/registry";
import { createMemoryStore } from "@/lib/db/memory-store";
import { createFakeAI } from "@/lib/services/ai/fake";
import { buildSeed } from "@/supabase/seed";
import { createFromText, newCourse, retryBatch } from "./create";

const now = new Date("2026-06-01T00:00:00Z");
const config = buildConfig([]);

describe("creating content", () => {
  it("makes several items, and keeps the text when it fails", async () => {
    const store = createMemoryStore(buildSeed(now));
    const down = { ...createFakeAI(), draftContent: () => Promise.reject(new Error("down")) };
    const batch = await createFromText(store, down, config, "teach branches", "admin", now);
    expect((await store.find("content_batches", { where: { id: batch.id } }))[0]).toMatchObject({ status: "failed", topic_brief: "teach branches" });
    await retryBatch(store, createFakeAI(), config, batch.id, now);
    expect(await store.find("content_batch_items", { where: { batch_id: batch.id } })).toHaveLength(2);
  });
  it("keeps a new course unpublished", async () => {
    const store = createMemoryStore(buildSeed(now));
    const [level] = await store.find("levels");
    const batch = await newCourse(store, createFakeAI(), config, { levelId: level.id, appName: "Plant Pal", brief: "plants" }, "admin", now);
    expect((await store.find("tracks", { where: { id: batch.track_id! } }))[0]).toMatchObject({ slug: "plant-pal", is_published: false });
  });
});
