import { describe, expect, it } from "vitest";

import { createMemoryStore } from "@/lib/db/memory-store";
import { assertTestDatabase } from "@/lib/test-db/guard";
import { buildSeed } from "@/supabase/seed";
import { parseOffset, SCENARIOS } from "./scenarios";

const now = new Date("2026-06-01T00:00:00Z");
const after = async (name: string) => {
  const store = createMemoryStore(buildSeed(now));
  await SCENARIOS[name](store, now);
  return store;
};

describe("scenarios", () => {
  it("each reaches its end state", async () => {
    expect(await (await after("lapse")).find("track_enrollments", { where: { status: "lapsed" } })).not.toHaveLength(0);
    expect((await (await after("guide-change")).find("guides"))[0].status).toBe("changed");
    expect(await (await after("publish-update")).find("article_versions", { where: { tell_readers: true, published_at: now.toISOString() } })).toHaveLength(1);
    expect(await (await after("throttle")).find("ai_usage_events", { where: { at: now.toISOString() } })).toHaveLength(1);
    expect(await (await after("idea-ready")).find("idea_projects", { where: { state: "ready", created_at: now.toISOString() } })).toHaveLength(1);
    expect(await (await after("ab-sample")).find("ab_tests", { where: { started_at: now.toISOString() } })).toHaveLength(1);
  });
  it("reads offsets, and the clock script refuses production", () => {
    expect(parseOffset("+7d")).toBe(604_800_000);
    expect(() => parseOffset("7")).toThrow();
    expect(() => assertTestDatabase({ APP_ENV: "production" })).toThrow();
  });
});
