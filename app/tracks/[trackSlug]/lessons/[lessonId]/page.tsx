import { notFound } from "next/navigation";

import { LessonContent } from "@/components/lesson/lesson-content";
import { fetchTrackBySlug } from "@/lib/tracks/fetch-tracks";
import { fetchTrackLessonPlan } from "@/lib/tracks/fetch-track-lesson-plan";
import { fetchLessonStepProgress } from "@/lib/curriculum/fetch-lesson-step-progress";
import { getAllLessons, getLessonByRouteParam, getLessonPlanMeta } from "@/lib/curriculum/lesson-plan-data";
import { completedStepKey } from "@/lib/curriculum/lesson-step-local";
import { toCompletedStepsByLessonId } from "@/lib/curriculum/progress-to-map";
import { getLessonUnlockState } from "@/lib/tracks/lesson-unlock";

type PageProps = {
  params: Promise<{ trackSlug: string; lessonId: string }>;
};

export default async function TrackLessonPage({ params }: PageProps) {
  const { trackSlug, lessonId } = await params;

  const track = await fetchTrackBySlug(trackSlug);
  if (!track) notFound();

  const plan = await fetchTrackLessonPlan(track.id);
  if (!plan) notFound();

  const lessons = getAllLessons(plan.content);
  const planMeta = getLessonPlanMeta(plan.content);

  const { userId: progressUserId, steps } = await fetchLessonStepProgress(plan.slug);

  const completedStepsByLessonId = toCompletedStepsByLessonId(steps);
  const unlockStateMap = getLessonUnlockState(lessons, completedStepsByLessonId);

  const lesson = getLessonByRouteParam(lessonId, lessons);
  if (!lesson) notFound();

  const unlockStatus = unlockStateMap.get(lesson.id);
  if (unlockStatus === "locked" || !unlockStatus) notFound();

  const completedStepKeys = steps.map((s) =>
    completedStepKey(s.lessonId, s.stepNumber),
  );

  return (
    <LessonContent
      key={lesson.id}
      plan={planMeta}
      lesson={lesson}
      useServerStepProgress={Boolean(progressUserId)}
      completedStepKeys={completedStepKeys}
    />
  );
}
