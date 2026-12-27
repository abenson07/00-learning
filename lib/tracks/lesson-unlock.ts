import type { CurriculumLesson } from "@/lib/curriculum/lesson-plan-data";

export type LessonUnlockStatus = "completed" | "unlocked" | "locked";

export function getLessonUnlockState(
  lessons: CurriculumLesson[],
  completedStepsByLessonId: Map<string, Set<number>>
): Map<string, LessonUnlockStatus> {
  const sorted = [...lessons].sort((a, b) => a.number - b.number);
  const result = new Map<string, LessonUnlockStatus>();
  let previousCompleted = true;
  for (const lesson of sorted) {
    const completedSteps = completedStepsByLessonId.get(lesson.id) ?? new Set();
    const isCompleted = lesson.steps.length > 0 && lesson.steps.every((s) => completedSteps.has(s.number));
    if (isCompleted) {
      result.set(lesson.id, "completed");
    } else if (previousCompleted) {
      result.set(lesson.id, "unlocked");
    } else {
      result.set(lesson.id, "locked");
    }
    previousCompleted = isCompleted;
  }
  return result;
}
