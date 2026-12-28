import { describe, expect, it } from "vitest";

import { createMemoryStore } from "@/lib/db/memory-store";
import { buildSeed } from "@/supabase/seed";
import { grantProficiencies, isRefresher } from "./index";

const now = new Date("2026-06-01T00:00:00Z");

describe("proficiencies", () => {
  it("grants once", async () => {
    const store = createMemoryStore(buildSeed(now));
    await grantProficiencies(store, "u", "lesson-01", ["up-and-running"], now);
    await grantProficiencies(store, "u", "lesson-01", ["up-and-running"], now);
    expect(await store.find("user_proficiencies", { where: { user_id: "u" } })).toHaveLength(1);
  });
  it("marks refreshers only for held slugs", () => {
    expect(isRefresher(["a"], new Set(["a"]))).toBe(true);
    expect(isRefresher(["a", "b"], new Set(["a"]))).toBe(false);
    expect(isRefresher([], new Set(["a"]))).toBe(false);
  });
});
