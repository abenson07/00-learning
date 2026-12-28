import { describe, expect, it } from "vitest";

import { createMemoryStore } from "@/lib/db/memory-store";
import { buildSeed } from "@/supabase/seed";
import { TRACKS } from "@/supabase/seed/content";
import { personaId } from "@/supabase/seed/learners";
import { bundleTotal } from "./bundle";
import { purchaseCourses } from "./purchase";

const now = new Date("2026-06-01T00:00:00Z");
const base = { userId: personaId("new"), idempotencyKey: "k1", now, discountPercent: 0, allowBundle: true };

describe("purchase", () => {
  it("writes one purchase on a double submit", async () => {
    const store = createMemoryStore(buildSeed(now));
    const a = await purchaseCourses(store, { ...base, trackIds: [TRACKS.movie] });
    const b = await purchaseCourses(store, { ...base, trackIds: [TRACKS.movie] });
    expect(b.id).toBe(a.id);
    expect(await store.find("purchases", { where: { user_id: base.userId } })).toHaveLength(1);
  });
  it("prices from the server, and the stand-in payment refuses anything above $0", async () => {
    const store = createMemoryStore(buildSeed(now));
    await store.update("tracks", { id: TRACKS.movie }, { price_cents: 4900 });
    await expect(purchaseCourses(store, { ...base, trackIds: [TRACKS.movie] })).rejects.toThrow("free checkouts");
    expect(await store.find("purchases", { where: { user_id: base.userId } })).toHaveLength(0);
  });
  it("leaves nothing behind when it refuses", async () => {
    const store = createMemoryStore(buildSeed(now));
    await expect(purchaseCourses(store, { ...base, trackIds: [TRACKS.movie, "nope"] })).rejects.toThrow();
    await expect(purchaseCourses(store, { ...base, allowBundle: false, trackIds: [TRACKS.movie, TRACKS.followUp] })).rejects.toThrow();
    expect(await store.find("purchases", { where: { user_id: base.userId } })).toHaveLength(0);
    expect(await store.find("track_enrollments", { where: { user_id: base.userId } })).toHaveLength(0);
  });
  it("makes bundles unstarted, with a rounded discount", async () => {
    const store = createMemoryStore(buildSeed(now));
    await purchaseCourses(store, { ...base, trackIds: [TRACKS.movie, TRACKS.followUp] });
    expect((await store.find("track_enrollments", { where: { user_id: base.userId } })).map((e) => e.status)).toEqual(["unstarted", "unstarted"]);
    expect(bundleTotal([999, 999], 15)).toEqual({ total: 1698, discount: 15 });
  });
});
