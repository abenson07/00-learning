import { effectiveStatus } from "@/lib/access/rules";
import { findOne, type Store } from "@/lib/db/store";
import { mergeSkillLessons, skillLessonsFor } from "@/lib/lessons/skills";
import type { EnrollmentStatus, Row } from "@/lib/db/types";
import type { CurriculumLesson } from "@/lib/curriculum/lesson-plan-data";

export type CourseState = EnrollmentStatus | "none";
export type Course = {
  track: Row<"tracks">;
  level: Row<"levels"> | null;
  lessons: CurriculumLesson[];
  enrollment: Row<"track_enrollments"> | null;
  state: CourseState;
};

export async function publishedLessons(store: Store, track: Row<"tracks">): Promise<CurriculumLesson[]> {
  if (!track.published_version_id) return [];
  const version = await findOne(store, "lesson_plan_versions", { id: track.published_version_id });
  return [...(version?.content.lessons ?? [])].sort((a, b) => a.number - b.number);
}

/** Learners see published courses that are public, their own, or ones they are enrolled in. */
export async function listCourses(store: Store, viewerId: string | null, now: Date): Promise<Course[]> {
  const [tracks, levels, enrollments] = await Promise.all([
    store.find("tracks", { where: { is_published: true }, orderBy: "title" }),
    store.find("levels", { orderBy: "position" }),
    viewerId ? store.find("track_enrollments", { where: { user_id: viewerId } }) : Promise.resolve([]),
  ]);
  const visible = tracks.filter(
    (t) => t.owner_user_id === null || t.owner_user_id === viewerId || enrollments.some((e) => e.track_id === t.id),
  );
  return Promise.all(
    visible.map(async (track) => {
      const enrollment = enrollments.find((e) => e.track_id === track.id) ?? null;
      return {
        track,
        level: levels.find((l) => l.id === track.level_id) ?? null,
        lessons: viewerId
          ? mergeSkillLessons(await publishedLessons(store, track), await skillLessonsFor(store, track.id, viewerId))
          : await publishedLessons(store, track),
        enrollment,
        state: enrollment ? effectiveStatus(enrollment, now) : ("none" as const),
      };
    }),
  );
}

export async function getCourse(store: Store, slug: string, viewerId: string | null, now: Date): Promise<Course | null> {
  return (await listCourses(store, viewerId, now)).find((c) => c.track.slug === slug) ?? null;
}

/** What a locked lesson may show. */
export function lessonOutline(lesson: CurriculumLesson) {
  return { id: lesson.id, number: lesson.number, title: lesson.title, summary: lesson.summary ?? lesson.subtitle };
}

export const formatPrice = (cents: number) => (cents % 100 === 0 ? `$${cents / 100}` : `$${(cents / 100).toFixed(2)}`);
export const accessLabel = (days: number | null) => (days === null ? null : `${days}-day access`);
