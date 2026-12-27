import type { LessonStepProgressRow } from "@/lib/curriculum/fetch-lesson-step-progress";

export function toCompletedStepsByLessonId(
  progressRows: LessonStepProgressRow[]
): Map<string, Set<number>> {
  const map = new Map<string, Set<number>>();
  for (const row of progressRows) {
    let set = map.get(row.lessonId);
    if (!set) {
      set = new Set();
      map.set(row.lessonId, set);
    }
    set.add(row.stepNumber);
  }
  return map;
}
