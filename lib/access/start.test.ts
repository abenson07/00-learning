import { describe, expect, it } from "vitest";

import { createMemoryStore } from "@/lib/db/memory-store";
import { addDays } from "@/lib/clock";
import { buildSeed } from "@/supabase/seed";
import { TRACKS } from "@/supabase/seed/content";
import { personaId } from "@/supabase/seed/learners";
import { startCourse } from "./start";

const now = new Date("2026-06-01T00:00:00Z");

describe("start a course", () => {
  it("keeps the first date and matches the flag", async () => {
    const store = createMemoryStore(buildSeed(now));
    const user = personaId("two");
    const first = await startCourse(store, user, TRACKS.followUp, now);
    const again = await startCourse(store, user, TRACKS.followUp, addDays(now, 3));
    expect(again.started_at).toBe(first.started_at);
    const [flag] = await store.find("user_flags", { where: { user_id: user, key: "course:follow-up" } });
    expect(flag.expires_at).toBe(first.expires_at);
  });
  it("refuses a queued course with the reason", async () => {
    const store = createMemoryStore(buildSeed(now));
    await expect(startCourse(store, personaId("sequence"), TRACKS.followUp, now)).rejects.toThrow("before this one");
  });
});
