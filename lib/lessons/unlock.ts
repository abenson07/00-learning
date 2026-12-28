import type { CurriculumLesson } from "@/lib/curriculum/lesson-plan-data";

export type LessonState = "completed" | "unlocked" | "locked";

/**
 * A lesson opens when the one before it has a completion record. Records are permanent,
 * so a changed course never re-locks a finished lesson.
 */
export function lessonStates(lessons: Pick<CurriculumLesson, "id" | "number" | "optional">[], completed: Set<string>): Map<string, LessonState> {
  const out = new Map<string, LessonState>();
  let previousDone = true;
  for (const lesson of [...lessons].sort((a, b) => a.number - b.number)) {
    const done = completed.has(lesson.id);
    out.set(lesson.id, done ? "completed" : previousDone ? "unlocked" : "locked");
    if (!lesson.optional) previousDone = done;
  }
  return out;
}

/** Whether this lesson is ready to be marked finished. */
export function meetsBar(criterionIds: string[], ticked: Set<string>, quiz: { required: boolean; passed: boolean }): boolean {
  return criterionIds.every((id) => ticked.has(id)) && (!quiz.required || quiz.passed);
}
