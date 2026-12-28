import { describe, expect, it } from "vitest";

import { createMemoryStore } from "@/lib/db/memory-store";
import { buildSeed } from "@/supabase/seed";
import { personaId } from "@/supabase/seed/learners";
import { articleAccess, canOpen, lessonSlugs } from "./access";

const now = new Date("2026-06-01T00:00:00Z");

describe("article access", () => {
  it("locks later lessons unless reading ahead, and everything without a course", async () => {
    const store = createMemoryStore(buildSeed(now));
    const version = (await store.find("lesson_plan_versions", { where: { lesson_plan_slug: "movie-tracker" } }))[0];
    const later = lessonSlugs(version.content.lessons[6]).at(-1)!;
    const midway = await articleAccess(store, personaId("midway"), now, false);
    expect(canOpen(midway, { slug: later })).toBe(false);
    expect(canOpen(await articleAccess(store, personaId("midway"), now, true), { slug: later })).toBe(true);
    expect(canOpen(await articleAccess(store, personaId("new"), now, true), { slug: later })).toBe(false);
    expect(canOpen(midway, { slug: "not-in-any-lesson" })).toBe(true);
  });
});
