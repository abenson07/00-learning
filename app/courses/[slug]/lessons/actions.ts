"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { setCriterion } from "@/lib/lessons/criteria";
import { completeLesson } from "@/lib/lessons/complete";
import { loadLesson } from "@/lib/lessons/load-lesson";
import { setStepDone } from "@/lib/lessons/step-progress";
import { answerQuestion, openAttempt, type QuizView } from "@/lib/quiz/attempts";
import { requireViewer } from "@/lib/server/context";

const text = (form: FormData, key: string) => String(form.get(key) ?? "");
const lessonPath = (slug: string, lessonId: string) => `/courses/${encodeURIComponent(slug)}/lessons/${encodeURIComponent(lessonId)}`;

export async function tickStepAction(form: FormData) {
  const context = await requireViewer();
  await setStepDone(context, text(form, "slug"), text(form, "lessonId"), text(form, "stepId"), text(form, "on") === "1");
  revalidatePath("/", "layout");
}

export async function criterionAction(form: FormData) {
  const context = await requireViewer();
  const [slug, lessonId] = [text(form, "slug"), text(form, "lessonId")];
  const loaded = await loadLesson(context, slug, lessonId);
  const criterion = loaded.kind === "open" ? loaded.lesson.acceptance_criteria.find((c) => c.id === text(form, "criterionId")) : undefined;
  if (loaded.kind !== "open" || !criterion) return;
  try {
    await setCriterion(context.store, {
      userId: context.viewer.id, trackId: loaded.course.track.id, lessonId, criterion,
      on: text(form, "on") === "1", report: text(form, "report"), now: context.clock.now(),
    });
  } catch (error) {
    redirect(`${lessonPath(slug, lessonId)}?error=${encodeURIComponent((error as Error).message)}#criteria`);
  }
  revalidatePath("/", "layout");
}

export async function completeLessonAction(form: FormData) {
  const context = await requireViewer();
  const [slug, lessonId] = [text(form, "slug"), text(form, "lessonId")];
  let to: string;
  try {
    const { nextLessonId } = await completeLesson(context, slug, lessonId);
    to = nextLessonId ? `${lessonPath(slug, lessonId)}?done=1` : `/courses/${encodeURIComponent(slug)}`;
  } catch (error) {
    to = `${lessonPath(slug, lessonId)}?error=${encodeURIComponent((error as Error).message)}#criteria`;
  }
  revalidatePath("/", "layout");
  redirect(to);
}

export async function openQuizAction(slug: string, lessonId: string, retake = false): Promise<QuizView> {
  return openAttempt(await requireViewer(), slug, lessonId, retake);
}

export async function answerQuizAction(slug: string, lessonId: string, attemptId: string, questionId: string, choiceId: string): Promise<QuizView> {
  const view = await answerQuestion(await requireViewer(), slug, lessonId, attemptId, questionId, choiceId);
  if (view.finished) revalidatePath("/", "layout");
  return view;
}
