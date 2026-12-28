import { describe, expect, it } from "vitest";

import { createMemoryStore } from "@/lib/db/memory-store";
import type { Signed } from "@/lib/server/context";
import { changeSummaries } from "./changed";

async function context() {
  const store = createMemoryStore();
  await store.insert("article_versions", [
    { id: "v1", article_id: 1, number: 1 },
    { id: "v2", article_id: 1, number: 2, tell_readers: true, change_summary: "two" },
    { id: "v3", article_id: 1, number: 3, tell_readers: false, change_summary: "quiet" },
    { id: "v4", article_id: 1, number: 4, tell_readers: true, change_summary: "four" },
  ]);
  return { store, viewer: { id: "u" }, flags: { changedSinceRead: true } } as unknown as Signed;
}

describe("changed since you read it", () => {
  it("shows told updates only, and nothing if never read", async () => {
    const c = await context();
    expect(await changeSummaries(c, 1, "v4")).toEqual([]);
    await c.store.insert("article_reads", [{ user_id: "u", article_id: 1, version_id: "v1" }]);
    expect(await changeSummaries(c, 1, "v4")).toEqual(["two", "four"]);
  });
});
