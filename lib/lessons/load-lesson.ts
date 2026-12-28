/** Everything one lesson page needs, after checking the person may see it. */
import { effectiveStatus, canRead } from "@/lib/access/rules";
import { getCourse, lessonOutline, type Course } from "@/lib/courses/queries";
import { findOne } from "@/lib/db/store";
import type { Row } from "@/lib/db/types";
import type { CurriculumLesson } from "@/lib/curriculum/lesson-plan-data";
import type { Signed } from "@/lib/server/context";
import { lessonStates, type LessonState } from "./unlock";

export type LoadedLesson =
  | { kind: "missing" }
  | { kind: "no-access"; slug: string }
  | { kind: "locked"; course: Course; outline: ReturnType<typeof lessonOutline> }
  | {
      kind: "open";
      course: Course;
      lesson: CurriculumLesson;
      state: LessonState;
      states: Map<string, LessonState>;
      ticked: Set<string>;
      reports: Record<string, string>;
      stepsDone: Set<string>;
      setup: Row<"learner_setup"> | null;
      held: Set<string>;
      reads: Set<number>;
      quiz: { required: boolean; passed: boolean; id: string | null };
      changed: boolean;
    };

export async function loadLesson(context: Signed, slug: string, lessonId: string): Promise<LoadedLesson> {
  const { store, clock, viewer, flags } = context;
  const course = await getCourse(store, slug, viewer.id, clock.now());
  const lesson = course?.lessons.find((l) => l.id === lessonId);
  if (!course || !lesson) return { kind: "missing" };
  if (!course.enrollment || !canRead(effectiveStatus(course.enrollment, clock.now()))) return { kind: "no-access", slug };

  const mine = { user_id: viewer.id, track_id: course.track.id };
  const completions = await store.find("lesson_completions", { where: mine });
  const states = lessonStates(course.lessons, new Set(completions.map((c) => c.lesson_id)));
  const state = states.get(lesson.id)!;
  if (state === "locked") return { kind: "locked", course, outline: lessonOutline(lesson) };

  const [criteria, steps, setup, proficiencies, earned, reads, quizRow, seen] = await Promise.all([
    store.find("criterion_progress", { where: { ...mine, lesson_id: lesson.id } }),
    store.find("lesson_step_progress", { where: { user_id: viewer.id, lesson_id: lesson.id } }),
    findOne(store, "learner_setup", { user_id: viewer.id }),
    store.find("proficiencies"),
    store.find("user_proficiencies", { where: { user_id: viewer.id } }),
    store.find("article_reads", { where: { user_id: viewer.id } }),
    findOne(store, "quizzes", { lesson_plan_version_id: course.track.published_version_id!, lesson_id: lesson.id }),
    findOne(store, "lesson_version_seen", { ...mine, lesson_id: lesson.id }),
  ]);
  const passed = quizRow ? (await store.find("quiz_attempts", { where: { user_id: viewer.id, quiz_id: quizRow.id, passed: true }, limit: 1 })).length > 0 : false;
  return {
    kind: "open",
    course,
    lesson,
    state,
    states,
    ticked: new Set(criteria.filter((c) => c.ticked_at).map((c) => c.criterion_id)),
    reports: Object.fromEntries(criteria.map((c) => [c.criterion_id, c.report_text ?? ""])),
    stepsDone: new Set(steps.map((s) => s.step_id)),
    setup,
    held: new Set(proficiencies.filter((p) => earned.some((e) => e.proficiency_id === p.id)).map((p) => p.slug)),
    reads: new Set(reads.map((r) => r.article_id)),
    quiz: { required: flags.lessonQuiz === true && Boolean(quizRow), passed, id: quizRow?.id ?? null },
    changed: state === "completed" && Boolean(seen) && seen!.version_id !== course.track.published_version_id,
  };
}
