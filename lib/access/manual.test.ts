import { describe, expect, it } from "vitest";

import { createMemoryStore } from "@/lib/db/memory-store";
import { buildSeed } from "@/supabase/seed";
import { personaId } from "@/supabase/seed/learners";
import { setManualAccess } from "./manual";

const now = new Date("2026-06-01T00:00:00Z");
const base = { userId: personaId("new"), slug: "movie-tracker", adminId: personaId("admin"), now, days: 42 };

describe("manual access", () => {
  it("writes no purchase and uses the default length", async () => {
    const store = createMemoryStore(buildSeed(now));
    await setManualAccess(store, { ...base, on: true });
    const [e] = await store.find("track_enrollments", { where: { user_id: base.userId } });
    expect([e.source, e.expires_at]).toEqual(["manual", "2026-07-13T00:00:00.000Z"]);
    expect(await store.find("purchases", { where: { user_id: base.userId } })).toHaveLength(0);
  });
  it("can never expire, and can be turned off", async () => {
    const store = createMemoryStore(buildSeed(now));
    await setManualAccess(store, { ...base, on: true, never: true });
    const where = { user_id: base.userId };
    expect((await store.find("track_enrollments", { where }))[0].expires_at).toBeNull();
    await setManualAccess(store, { ...base, on: false });
    expect((await store.find("track_enrollments", { where }))[0].status).toBe("lapsed");
  });
});
