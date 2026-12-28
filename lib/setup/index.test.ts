import { describe, expect, it } from "vitest";

import { createMemoryStore } from "@/lib/db/memory-store";
import { buildSeed } from "@/supabase/seed";
import { saveSetup } from "./index";

const now = new Date("2026-06-01T00:00:00Z");
const base = { levelId: null, toolIds: [], platformIds: [], byHandIds: [] };

describe("setup", () => {
  it("checks kinds and the other name, and lets you skip", async () => {
    const store = createMemoryStore(buildSeed(now));
    const platform = (await store.find("products", { where: { kind: "platform" } }))[0];
    await expect(saveSetup(store, "u", { ...base, toolIds: [platform.id] }, now)).rejects.toThrow("coding tools");
    await expect(saveSetup(store, "u", { ...base, otherSelected: true }, now)).rejects.toThrow("Name");
    await saveSetup(store, "u", { ...base, skipped: true }, now);
    expect((await store.find("learner_setup", { where: { user_id: "u" } }))[0].completed_at).toBeTruthy();
  });
});
