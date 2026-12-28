/** Learn-by-hand lessons sit after their lesson number for people who chose the skill. They never block. */
import { findOne, type Store } from "@/lib/db/store";
import type { CurriculumLesson } from "@/lib/curriculum/lesson-plan-data";

export function mergeSkillLessons(lessons: CurriculumLesson[], extra: { after_lesson_number: number; lesson: CurriculumLesson }[]): CurriculumLesson[] {
  const added = extra.map((e) => ({ ...e.lesson, number: e.after_lesson_number + 0.5, optional: true }));
  return [...lessons, ...added].sort((a, b) => a.number - b.number);
}

export async function skillLessonsFor(store: Store, trackId: string, userId: string) {
  const setup = await findOne(store, "learner_setup", { user_id: userId });
  const chosen = setup?.learn_by_hand_proficiency_ids ?? [];
  return chosen.length ? store.find("skill_lessons", { where: { track_id: trackId, proficiency_id: chosen } }) : [];
}
