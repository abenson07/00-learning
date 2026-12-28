import type { Signed } from "@/lib/server/context";
import { loadLesson } from "./load-lesson";

/** Ticks are kept by step id, so reordering steps keeps them. They never unlock anything. */
export async function setStepDone(context: Signed, slug: string, lessonId: string, stepId: string, on: boolean) {
  const loaded = await loadLesson(context, slug, lessonId);
  if (loaded.kind !== "open") throw new Error("This lesson isn't open.");
  const step = loaded.lesson.steps.find((s) => s.id === stepId);
  if (!step) throw new Error("No such step.");
  const { store, viewer, clock } = context;
  const where = { user_id: viewer.id, lesson_id: lessonId, step_id: stepId };
  await store.remove("lesson_step_progress", where);
  if (on) await store.insert("lesson_step_progress", [{ ...where, plan_id: loaded.course.lessons.length ? loaded.course.track.slug : slug, step_number: step.number, completed_at: clock.now().toISOString() }]);
}
