import { describe, expect, it } from "vitest";

import { createMemoryStore } from "@/lib/db/memory-store";
import { buildSeed } from "@/supabase/seed";
import { TRACKS } from "@/supabase/seed/content";
import { personaId } from "@/supabase/seed/learners";
import { listLearners, setPersonFlag, setTiming } from "./learners";

const now = new Date("2026-06-01T00:00:00Z");
const user = personaId("new");
const flag = { userId: user, adminId: personaId("admin"), now, expiresInDays: 42 };

describe("learner admin", () => {
  it("sorts by days left with lifetime last", async () => {
    const store = createMemoryStore(buildSeed(now));
    const rows = await listLearners(store, now, { sort: "days" });
    expect(rows.at(-1)!.daysLeft).toBeNull();
    expect(rows[0].daysLeft).not.toBeNull();
  });
  it("sets a flag with an expiry, never, or refuses", async () => {
    const store = createMemoryStore(buildSeed(now));
    await setPersonFlag(store, { ...flag, key: "library", value: false });
    expect((await store.find("user_flags", { where: { user_id: user, key: "library" } }))[0].expires_at).toBe("2026-07-13T00:00:00.000Z");
    await setPersonFlag(store, { ...flag, key: "course:movie-tracker", value: true, never: true });
    expect((await store.find("track_enrollments", { where: { user_id: user } }))[0].status).toBe("active");
    await expect(setPersonFlag(store, { ...flag, key: "library", value: true, expiresInDays: -1 })).rejects.toThrow("future");
    await expect(setPersonFlag(store, { ...flag, key: "ab:1", value: "B" })).rejects.toThrow("by hand");
  });
  it("reopens a lapsed course and leaves others alone", async () => {
    const store = createMemoryStore(buildSeed(now));
    const lapsed = personaId("lapsed");
    const others = await store.find("track_enrollments", { where: { user_id: personaId("midway") } });
    await setTiming(store, { userId: lapsed, trackId: TRACKS.movie, days: 100, now });
    const [e] = await store.find("track_enrollments", { where: { user_id: lapsed } });
    const [f] = await store.find("user_flags", { where: { user_id: lapsed, key: "course:movie-tracker" } });
    expect([e.status, f.expires_at]).toEqual(["active", e.expires_at]);
    expect(await store.find("track_enrollments", { where: { user_id: personaId("midway") } })).toEqual(others);
  });
});
