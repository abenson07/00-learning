import { canRead, effectiveStatus } from "@/lib/access/rules";
import { publishedLessons } from "@/lib/courses/queries";
import type { Store } from "@/lib/db/store";
import type { Row } from "@/lib/db/types";
import type { CurriculumLesson } from "@/lib/curriculum/lesson-plan-data";
import { lessonStates } from "@/lib/lessons/unlock";

export const lessonSlugs = (lesson: CurriculumLesson) => [
  ...lesson.foundational_reading.map((r) => r.article_id),
  ...lesson.steps.flatMap((s) => s.inline_articles.map((a) => a.article_id)),
];

export type ArticleAccess = Map<string, boolean>;

/**
 * Which article slugs that belong to lessons this person can open.
 * Slugs missing from the map belong to no lesson and are open to everyone signed in.
 */
export async function articleAccess(store: Store, userId: string, now: Date, readAhead: boolean): Promise<ArticleAccess> {
  const [tracks, enrollments, completions] = await Promise.all([
    store.find("tracks", { where: { is_published: true } }),
    store.find("track_enrollments", { where: { user_id: userId } }),
    store.find("lesson_completions", { where: { user_id: userId } }),
  ]);
  const out: ArticleAccess = new Map();
  for (const track of tracks) {
    const lessons = await publishedLessons(store, track);
    const enrollment = enrollments.find((e) => e.track_id === track.id);
    const open = enrollment ? canRead(effectiveStatus(enrollment, now)) : false;
    const states = lessonStates(lessons, new Set(completions.filter((c) => c.track_id === track.id).map((c) => c.lesson_id)));
    for (const lesson of lessons) {
      const allowed = open && (readAhead || states.get(lesson.id) !== "locked");
      for (const slug of lessonSlugs(lesson)) out.set(slug, Boolean(out.get(slug)) || allowed);
    }
  }
  return out;
}

export const canOpen = (access: ArticleAccess, article: Pick<Row<"article">, "slug">, admin = false) => admin || access.get(article.slug) !== false;
