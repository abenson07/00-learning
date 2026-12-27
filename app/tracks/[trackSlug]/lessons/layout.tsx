import { notFound, redirect } from "next/navigation";

import { MainAppShell } from "@/components/layout/main-app-shell";
import { LapsedAccessNotice } from "@/components/tracks/lapsed-access-notice";
import { TrackLessonSidebar } from "@/components/tracks/track-lesson-sidebar";
import { createClient } from "@/lib/supabase/server";
import { getEnrollmentForTrack } from "@/lib/tracks/enrollment";
import { fetchTrackBySlug } from "@/lib/tracks/fetch-tracks";
import { fetchTrackLessonPlan } from "@/lib/tracks/fetch-track-lesson-plan";
import { fetchLessonStepProgress } from "@/lib/curriculum/fetch-lesson-step-progress";
import { getAllLessons, getLessonPlanMeta } from "@/lib/curriculum/lesson-plan-data";
import { toCompletedStepsByLessonId } from "@/lib/curriculum/progress-to-map";
import { getLessonUnlockState } from "@/lib/tracks/lesson-unlock";
import type { LessonUnlockStatus } from "@/lib/tracks/lesson-unlock";

type LayoutProps = {
  children: React.ReactNode;
  params: Promise<{ trackSlug: string }>;
};

export default async function TrackLessonsLayout({ children, params }: LayoutProps) {
  const { trackSlug } = await params;

  const track = await fetchTrackBySlug(trackSlug);
  if (!track) notFound();

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub as string | undefined;

  if (!userId) {
    redirect("/auth/login");
  }

  const enrollment = await getEnrollmentForTrack(supabase, userId, track.id);
  if (!enrollment) {
    redirect(`/tracks/${trackSlug}`);
  }

  if (enrollment.status === "lapsed") {
    return (
      <MainAppShell>
        <LapsedAccessNotice trackId={track.id} trackSlug={trackSlug} />
      </MainAppShell>
    );
  }

  const plan = await fetchTrackLessonPlan(track.id);
  if (!plan) notFound();

  const lessons = getAllLessons(plan.content);
  const planMeta = getLessonPlanMeta(plan.content);

  const { userId: progressUserId, steps } = await fetchLessonStepProgress(plan.slug);

  const completedStepsByLessonId = toCompletedStepsByLessonId(steps);
  const unlockStateMap = getLessonUnlockState(lessons, completedStepsByLessonId);

  const unlockState: Record<string, LessonUnlockStatus> = {};
  for (const [id, status] of unlockStateMap.entries()) {
    unlockState[id] = status;
  }

  return (
    <MainAppShell
      mainSurface="lesson"
      sidebar={
        <TrackLessonSidebar
          trackSlug={trackSlug}
          plan={planMeta}
          lessons={lessons}
          unlockState={unlockState}
          initialCompletedSteps={steps}
          hasSession={Boolean(progressUserId)}
        />
      }
    >
      {children}
    </MainAppShell>
  );
}
