import { describe, expect, it } from "vitest";

import { createMemoryStore } from "@/lib/db/memory-store";
import { buildSeed } from "@/supabase/seed";
import { TRACKS } from "@/supabase/seed/content";
import { personaId } from "@/supabase/seed/learners";
import { sweepLapsed } from "./lapse";
import { purchaseCourses } from "./purchase";

const now = new Date("2026-06-01T00:00:00Z");

describe("lapse", () => {
  it("is safe to run twice and buying again keeps the work", async () => {
    const store = createMemoryStore(buildSeed(now));
    const user = personaId("lapsed");
    await sweepLapsed(store, now);
    expect(await sweepLapsed(store, now)).toBe(0);
    const before = await store.find("lesson_completions", { where: { user_id: user } });
    await purchaseCourses(store, { userId: user, trackIds: [TRACKS.movie], idempotencyKey: "again", now, discountPercent: 0, allowBundle: true });
    const [enrollment] = await store.find("track_enrollments", { where: { user_id: user } });
    expect(enrollment.status).toBe("active");
    expect(new Date(enrollment.expires_at!) > now).toBe(true);
    expect(await store.find("lesson_completions", { where: { user_id: user } })).toEqual(before);
  });
});
