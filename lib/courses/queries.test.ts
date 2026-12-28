import { describe, expect, it } from "vitest";

import { createMemoryStore } from "@/lib/db/memory-store";
import { buildSeed } from "@/supabase/seed";
import { accessLabel, getCourse, lessonOutline, listCourses } from "./queries";

const now = new Date("2026-06-01T00:00:00Z");

describe("courses", () => {
  it("hides unpublished courses", async () => {
    const store = createMemoryStore(buildSeed(now));
    await store.update("tracks", { slug: "follow-up" }, { is_published: false });
    expect((await listCourses(store, null, now)).map((c) => c.track.slug)).toEqual(["movie-tracker"]);
    expect(await getCourse(store, "follow-up", null, now)).toBeNull();
  });
  it("gives locked lessons no steps", async () => {
    const store = createMemoryStore(buildSeed(now));
    const course = (await getCourse(store, "movie-tracker", null, now))!;
    expect(lessonOutline(course.lessons[1])).not.toHaveProperty("steps");
  });
  it("shows no access length for lifetime courses", () => expect(accessLabel(null)).toBeNull());
});
