import { describe, expect, it } from "vitest";

import { personaId } from "@/supabase/seed/learners";
import { testContext } from "@/tests/context";
import { completeLesson } from "./complete";
import { loadLesson } from "./load-lesson";
import { setCriterion } from "./criteria";

describe("skill lessons", () => {
  it("appear only with the skill, lock nothing, and earn the proficiency", async () => {
    const without = await testContext(personaId("midway"));
    const plain = await loadLesson(without, "movie-tracker", "lesson-01");
    expect(plain.kind === "open" && plain.course.lessons).toHaveLength(7);

    const context = await testContext(personaId("byhand"));
    context.flags.lessonQuiz = false;
    const loaded = await loadLesson(context, "movie-tracker", "lesson-06");
    if (loaded.kind !== "open") throw new Error(loaded.kind);
    expect(loaded.course.lessons).toHaveLength(8);
    const skill = loaded.course.lessons.find((l) => l.optional)!;
    expect(loaded.states.get(skill.id)).toBe("unlocked");
    const opened = await loadLesson(context, "movie-tracker", skill.id);
    if (opened.kind !== "open") throw new Error(opened.kind);
    for (const criterion of opened.lesson.acceptance_criteria) {
      await setCriterion(context.store, { userId: context.viewer.id, trackId: opened.course.track.id, lessonId: skill.id, criterion, on: true, report: "ok", now: context.clock.now() });
    }
    await completeLesson(context, "movie-tracker", skill.id);
    expect(context.viewer.id && (await context.store.find("user_proficiencies", { where: { user_id: context.viewer.id, lesson_id: skill.id } })).length).toBeGreaterThan(0);
  });
});
