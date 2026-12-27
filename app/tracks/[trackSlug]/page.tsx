import { notFound } from "next/navigation";

import { MainAppShell } from "@/components/layout/main-app-shell";
import { EnrollButton } from "@/components/tracks/enroll-button";
import { createClient } from "@/lib/supabase/server";
import { getEnrollmentForTrack } from "@/lib/tracks/enrollment";
import { fetchTrackBySlug } from "@/lib/tracks/fetch-tracks";
import { fetchTrackLessonPlan } from "@/lib/tracks/fetch-track-lesson-plan";
import { fetchLessonStepProgress } from "@/lib/curriculum/fetch-lesson-step-progress";
import { getAllLessons } from "@/lib/curriculum/lesson-plan-data";
import { toCompletedStepsByLessonId } from "@/lib/curriculum/progress-to-map";
import { getLessonUnlockState } from "@/lib/tracks/lesson-unlock";

type PageProps = {
  params: Promise<{ trackSlug: string }>;
};

function accessLabel(accessDurationDays: number | null): string {
  return accessDurationDays == null
    ? "Lifetime access"
    : `${accessDurationDays}-day access`;
}

export default async function TrackDetailPage({ params }: PageProps) {
  const { trackSlug } = await params;
  const track = await fetchTrackBySlug(trackSlug);

  if (!track) notFound();

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub as string | undefined;

  const enrollment =
    userId ? await getEnrollmentForTrack(supabase, userId, track.id) : null;

  let continueHref: string | undefined;
  if (enrollment && (enrollment.status === "active" || enrollment.status === "completed")) {
    const lessonPlan = await fetchTrackLessonPlan(track.id);
    if (lessonPlan) {
      const lessons = getAllLessons(lessonPlan.content);
      const { steps } = await fetchLessonStepProgress(lessonPlan.slug);
      const completedStepsByLessonId = toCompletedStepsByLessonId(steps);
      const unlockStateMap = getLessonUnlockState(lessons, completedStepsByLessonId);
      const sorted = [...lessons].sort((a, b) => a.number - b.number);
      const firstIncomplete = sorted.find((l) => unlockStateMap.get(l.id) !== "completed");
      const targetLesson = firstIncomplete ?? sorted[sorted.length - 1];
      if (targetLesson) {
        continueHref = `/tracks/${trackSlug}/lessons/${encodeURIComponent(targetLesson.id)}`;
      }
    }
  }

  return (
    <MainAppShell>
      <main className="mx-auto min-h-svh w-full max-w-4xl p-4 md:p-6">
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {track.title}
          </h1>

          {track.description ? (
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              {track.description}
            </p>
          ) : null}

          <div className="mt-5 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1.5 text-xs font-medium text-foreground">
              <span
                className="size-2 shrink-0 rounded-full bg-sage"
                aria-hidden
              />
              {track.lessonCount}{" "}
              {track.lessonCount === 1 ? "lesson" : "lessons"}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1.5 text-xs font-medium text-foreground">
              {accessLabel(track.accessDurationDays)}
            </span>
          </div>

          <div className="mt-8">
            <EnrollButton
              trackId={track.id}
              trackSlug={track.slug}
              status={enrollment?.status ?? null}
              continueHref={continueHref}
            />
          </div>
        </div>
      </main>
    </MainAppShell>
  );
}
