import { describe, expect, it } from "vitest";

import { buildConfig } from "@/lib/config/registry";
import { createMemoryStore } from "@/lib/db/memory-store";
import { publishArticle } from "@/lib/content/publish";
import { fakeSpeech } from "@/lib/services/speech";
import { buildSeed } from "@/supabase/seed";
import { endTest, pickVariant, startTest, variantVersion } from "./ab";

const now = new Date("2026-06-01T00:00:00Z");
const config = buildConfig([]);

describe("A/B assignment", () => {
  it("is stable and close to half", () => {
    const picks = Array.from({ length: 10_000 }, (_, i) => pickVariant(`user-${i}`, "t"));
    expect(Math.abs(picks.filter((p) => p === "A").length - 5000)).toBeLessThan(200);
    expect(pickVariant("x", "t")).toBe(pickVariant("x", "t"));
  });
  it("needs twice the minimum to start, serves nothing when off, and publishes the winner", async () => {
    const store = createMemoryStore(buildSeed(now));
    const [article] = await store.find("article", { where: { id: 1 } });
    const b = await publishArticle(store, fakeSpeech, 1, { title: "B", summary: "", body: "B text" }, now);
    await store.update("article", { id: 1 }, { current_version_id: article.current_version_id });
    await store.remove("reader_events", { article_id: 1 });
    await store.remove("ab_tests", {});
    await store.remove("user_flags", { key: "ab:1" });
    const open = (n: number) => store.insert("reader_events", Array.from({ length: n }, (_, i) => ({ user_id: `r${i}`, article_id: 1, event: "article_opened" as const, at: now.toISOString() })));
    await open(59);
    await expect(startTest(store, config, 1, b.id, now)).rejects.toThrow("60");
    await open(60);
    const test = await startTest(store, config, 1, b.id, now);
    expect(await variantVersion(store, "r1", 1, false, now)).toBeNull();
    expect(await variantVersion(store, "r1", 1, true, now)).toBe(await variantVersion(store, "r1", 1, true, now));
    await endTest(store, fakeSpeech, test.id, "B", now);
    const [after] = await store.find("article", { where: { id: 1 } });
    expect(after.body_md).toBe("B text");
    expect(await variantVersion(store, "r1", 1, true, now)).toBeNull();
  });
});
