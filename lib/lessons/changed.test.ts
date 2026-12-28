import { describe, expect, it } from "vitest";

import { TRACKS } from "@/supabase/seed/content";
import { personaId } from "@/supabase/seed/learners";
import { testContext } from "@/tests/context";
import { markSeen } from "./changed";
import { loadLesson } from "./load-lesson";

describe("changed since you finished", () => {
  it("shows for an older seen version until opened", async () => {
    const context = await testContext(personaId("midway"));
    await markSeen(context, TRACKS.movie, "lesson-01", "older");
    const before = await loadLesson(context, "movie-tracker", "lesson-01");
    expect(before.kind === "open" && before.changed).toBe(true);
    await markSeen(context, TRACKS.movie, "lesson-01", before.kind === "open" ? before.course.track.published_version_id! : "");
    const after = await loadLesson(context, "movie-tracker", "lesson-01");
    expect(after.kind === "open" && [after.changed, after.state]).toEqual([false, "completed"]);
  });
});
