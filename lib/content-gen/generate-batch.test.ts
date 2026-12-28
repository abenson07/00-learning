import { describe, expect, it } from "vitest";

import { buildConfig } from "@/lib/config/registry";
import { createMemoryStore } from "@/lib/db/memory-store";
import { createFakeAI } from "@/lib/services/ai/fake";
import { runBatch } from "./generate-batch";

const now = new Date("2026-01-01T00:00:00Z");
const setup = async () => {
  const store = createMemoryStore();
  await store.insert("content_batches", [{ id: "b", topic_brief: "Git basics" }]);
  return store;
};

describe("batch generation", () => {
  it("returns lessons and articles in order", async () => {
    const store = await setup();
    await runBatch(store, createFakeAI(), buildConfig([]), "b", now);
    expect((await store.find("content_batch_items", { orderBy: "position" })).map((i) => i.item_type)).toEqual(["lesson", "article"]);
    expect((await store.find("content_batches"))[0].status).toBe("ready_for_review");
  });
  it("marks the batch failed on bad output", async () => {
    const store = await setup();
    const broken = { ...createFakeAI(), draftContent: async () => Promise.reject(new Error("bad")) };
    await expect(runBatch(store, broken, buildConfig([]), "b", now)).rejects.toThrow();
    expect((await store.find("content_batches"))[0].status).toBe("failed");
  });
});
