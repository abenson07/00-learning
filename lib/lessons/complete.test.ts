import { describe, expect, it } from "vitest";

import { TRACKS } from "@/supabase/seed/content";
import { personaId } from "@/supabase/seed/learners";
import { testContext } from "@/tests/context";
import { completeLesson } from "./complete";
import { setCriterion } from "./criteria";
import { loadLesson } from "./load-lesson";

describe("completing a lesson", () => {
  it("needs the bar, then completes once, ends the course and frees the next one", async () => {
    const context = await testContext(personaId("sequence"));
    const { store, viewer, clock } = context;
    await expect(completeLesson(context, "movie-tracker", "lesson-01")).rejects.toThrow();
    context.flags.lessonQuiz = false;
    for (let n = 1; n <= 7; n++) {
      const id = `lesson-0${n}`;
      const loaded = await loadLesson(context, "movie-tracker", id);
      if (loaded.kind !== "open") throw new Error(`${id} is ${loaded.kind}`);
      for (const criterion of loaded.lesson.acceptance_criteria) {
        await setCriterion(store, { userId: viewer.id, trackId: TRACKS.movie, lessonId: id, criterion, on: true, report: "ok", now: clock.now() });
      }
      await completeLesson(context, "movie-tracker", id);
      await completeLesson(context, "movie-tracker", id);
    }
    const enrollments = await store.find("track_enrollments", { where: { user_id: viewer.id }, orderBy: "sequence_position" });
    expect(enrollments.map((e) => e.status)).toEqual(["completed", "unstarted"]);
    expect(await store.find("lesson_completions", { where: { user_id: viewer.id } })).toHaveLength(7);
  });
});
