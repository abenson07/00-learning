import { describe, expect, it } from "vitest";

import { createMemoryStore } from "@/lib/db/memory-store";
import { buildSeed } from "@/supabase/seed";
import { personaId } from "@/supabase/seed/learners";
import { activeMinutes, aiSpend, articleAnalytics, courseAnalytics, learnerProfile, median } from "./analytics";

const now = new Date("2026-06-01T00:00:00Z");
const at = (m: number) => new Date(now.getTime() + m * 60_000).toISOString();

describe("analytics", () => {
  it("sums only gaps under five minutes", () => {
    expect(activeMinutes([at(0), at(4), at(9), at(12)])).toBe(7);
  });
  it("uses medians", () => expect(median([1, 2, 100])).toBe(2));
  it("builds a funnel, and copes with a course nobody has", async () => {
    const store = createMemoryStore(buildSeed(now));
    const movie = (await courseAnalytics(store, "movie-tracker"))!;
    expect(movie.lessons[0].finished).toBeGreaterThanOrEqual(movie.lessons[6].finished);
    await store.remove("track_enrollments", {});
    expect((await courseAnalytics(store, "movie-tracker"))!.enrolled).toBe(0);
  });
  it("shows nothing per reader with no readers", async () => {
    expect((await articleAnalytics(createMemoryStore(), 1)).perReader).toBeNull();
  });
  it("never carries highlight or note text into the profile", async () => {
    const store = createMemoryStore(buildSeed(now));
    const user = personaId("midway");
    await store.insert("highlights", [{ user_id: user, article_id: 1, quote: "SECRET-QUOTE" }]);
    await store.insert("notes", [{ user_id: user, article_id: 1, body: "SECRET-NOTE" }]);
    expect(JSON.stringify(await learnerProfile(store, user))).not.toContain("SECRET");
  });
  it("totals spend and keeps unknown costs apart", async () => {
    const store = createMemoryStore();
    await store.insert("ai_usage_events", [{ purpose: "ask", model: "m", cost_microusd: 5 }, { purpose: "intake", model: "m", cost_microusd: 7 }, { purpose: "ask", model: "m", cost_microusd: null }]);
    expect(await aiSpend(store)).toMatchObject({ totalMicro: 12, intakeMicro: 7, unknownCalls: 1 });
  });
});
