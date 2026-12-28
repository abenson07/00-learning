import { describe, expect, it } from "vitest";

import { createMemoryStore } from "@/lib/db/memory-store";
import { buildSeed } from "@/supabase/seed";
import { TRACKS } from "@/supabase/seed/content";
import { addSkillLesson, tagLesson } from "./course-extras";

const now = new Date("2026-06-01");

describe("course extras", () => {
  it("tags a lesson in a new version", async () => {
    const store = createMemoryStore(buildSeed(now));
    const [before] = await store.find("tracks", { where: { slug: "movie-tracker" } });
    const [version] = await store.find("lesson_plan_versions", { where: { id: before.published_version_id! } });
    await tagLesson(store, "movie-tracker", version.content.lessons[0].id, ["x"], now);
    const [after] = await store.find("tracks", { where: { slug: "movie-tracker" } });
    expect(after.published_version_id).not.toBe(before.published_version_id);
    expect(version.content.lessons[0].proficiencies).not.toEqual(["x"]);
  });
  it("only adds skill lessons for by-hand skills", async () => {
    const store = createMemoryStore(buildSeed(now));
    const [no] = await store.find("proficiencies", { where: { learnable_by_hand: false } });
    await expect(addSkillLesson(store, { trackId: TRACKS.movie, proficiencyId: no?.id ?? "none", after: 1, title: "t", body: "b" })).rejects.toThrow("by hand");
  });
});
