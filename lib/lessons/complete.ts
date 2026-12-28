import { transition } from "@/lib/access/rules";
import { findOne } from "@/lib/db/store";
import { grantProficiencies } from "@/lib/proficiencies";
import type { Signed } from "@/lib/server/context";
import { loadLesson } from "./load-lesson";
import { meetsBar } from "./unlock";

/** Records the finish, grants proficiencies and, after the last lesson, completes the course. Safe to repeat. */
export async function completeLesson(context: Signed, slug: string, lessonId: string): Promise<{ nextLessonId: string | null }> {
  const loaded = await loadLesson(context, slug, lessonId);
  if (loaded.kind !== "open") throw new Error("This lesson isn't open.");
  const { store, viewer, clock } = context;
  const { course, lesson, ticked, quiz } = loaded;
  const nextLessonId = course.lessons.find((l) => l.number > lesson.number && !l.optional)?.id ?? null;
  if (loaded.state === "completed") return { nextLessonId };
  if (!meetsBar(lesson.acceptance_criteria.map((c) => c.id), ticked, quiz)) throw new Error("Tick every item and pass the quiz first.");

  const now = clock.now();
  const mine = { user_id: viewer.id, track_id: course.track.id };
  await store.insert("lesson_completions", [{ ...mine, lesson_id: lesson.id, completed_at: now.toISOString() }]);
  await store.upsert("lesson_version_seen", [{ ...mine, lesson_id: lesson.id, version_id: course.track.published_version_id! }], ["user_id", "track_id", "lesson_id"]);
  await grantProficiencies(store, viewer.id, lesson.id, lesson.proficiencies ?? [], now);

  const done = await store.find("lesson_completions", { where: mine });
  const enrollment = course.enrollment!;
  if (enrollment.status === "active" && course.lessons.filter((l) => !l.optional).every((l) => done.some((d) => d.lesson_id === l.id))) {
    await store.update("track_enrollments", { id: enrollment.id }, { status: transition("active", "complete"), completed_at: now.toISOString() });
    if (enrollment.sequence_group) {
      const next = await findOne(store, "track_enrollments", { user_id: viewer.id, sequence_group: enrollment.sequence_group, sequence_position: (enrollment.sequence_position ?? 0) + 1 });
      if (next?.status === "queued") await store.update("track_enrollments", { id: next.id }, { status: transition("queued", "previousCompleted") });
    }
  }
  return { nextLessonId };
}
