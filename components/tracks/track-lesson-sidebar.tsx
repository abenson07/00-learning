"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Lock } from "lucide-react";

import { cn } from "@/lib/utils";
import type { CurriculumLesson, LessonPlanMeta } from "@/lib/curriculum/lesson-plan-data";
import { getLessonByRouteParam } from "@/lib/curriculum/lesson-plan-data";
import type { LessonStepProgressRow } from "@/lib/curriculum/fetch-lesson-step-progress";
import type { LessonUnlockStatus } from "@/lib/tracks/lesson-unlock";

export type TrackLessonSidebarProps = {
  trackSlug: string;
  plan: LessonPlanMeta;
  lessons: CurriculumLesson[];
  unlockState: Record<string, LessonUnlockStatus>;
  initialCompletedSteps?: LessonStepProgressRow[];
  hasSession?: boolean;
  className?: string;
};

export function TrackLessonSidebar({
  trackSlug,
  plan,
  lessons,
  unlockState,
  initialCompletedSteps = [],
  hasSession = false,
  className,
}: TrackLessonSidebarProps) {
  const params = useParams();
  const rawId = typeof params?.lessonId === "string" ? params.lessonId : undefined;
  const current = rawId ? getLessonByRouteParam(rawId, lessons) : undefined;

  const totalSteps = useMemo(
    () => lessons.reduce((sum, l) => sum + l.steps.length, 0),
    [lessons],
  );

  const completedCount = useMemo(() => {
    if (!hasSession) return 0;
    const seen = new Set<string>();
    for (const s of initialCompletedSteps) {
      seen.add(`${s.lessonId}:${s.stepNumber}`);
    }
    return seen.size;
  }, [hasSession, initialCompletedSteps]);

  const progressPercent =
    totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;

  const lessonsInOrder = useMemo(
    () => [...lessons].sort((a, b) => a.number - b.number),
    [lessons],
  );

  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-svh w-[min(100%,280px)] shrink-0 flex-col overflow-hidden py-6 pl-5 pr-4 text-foreground md:flex md:flex-col",
        className,
      )}
    >
      <div className="min-w-0 pl-0.5">
        <Link
          href={`/tracks/${trackSlug}`}
          className="mb-3 inline-flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          ← Back to track
        </Link>
        <p className="text-[13px] font-medium leading-snug text-foreground">
          {plan.title}
        </p>
        {current && (
          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
            Lesson {current.number}: {current.title}
          </p>
        )}
      </div>

      <div className="mt-8 border-t border-border/60 pt-6">
        <div className="flex items-baseline gap-1">
          <span className="text-4xl font-semibold tabular-nums tracking-tight text-foreground">
            {String(progressPercent).padStart(2, "0")}
          </span>
          <span className="text-lg font-medium text-muted-foreground">%</span>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
          course progress ({completedCount} of {totalSteps} steps)
        </p>
      </div>

      <nav
        className="mt-6 flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto border-t border-border/60 pt-6 pr-1 pb-4"
        aria-label="Lesson outline"
      >
        <section>
          <h2 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Lessons
          </h2>
          <ul className="mt-3 flex flex-col gap-0.5">
            {lessonsInOrder.map((lesson) => {
              const active = current?.id === lesson.id;
              const status = unlockState[lesson.id] ?? "locked";
              const isAccessible = status === "unlocked" || status === "completed";

              return (
                <li key={lesson.id} className="flex flex-col">
                  {isAccessible ? (
                    <Link
                      href={`/tracks/${trackSlug}/lessons/${encodeURIComponent(lesson.id)}`}
                      className={cn(
                        "block rounded-md px-2 py-2 text-[13px] leading-snug transition-colors",
                        active
                          ? "bg-zinc-200/90 font-medium text-zinc-900 shadow-sm"
                          : "text-zinc-600 hover:bg-zinc-100/90 hover:text-zinc-900",
                      )}
                      aria-current={active ? "page" : undefined}
                    >
                      <span className="font-mono text-[11px] text-zinc-500">
                        {String(lesson.number).padStart(2, "0")}
                      </span>{" "}
                      {lesson.title}
                    </Link>
                  ) : (
                    <span
                      className="flex items-center gap-1.5 rounded-md px-2 py-2 text-[13px] leading-snug text-zinc-400"
                      aria-label={`${lesson.title} (locked)`}
                    >
                      <span className="font-mono text-[11px] text-zinc-400">
                        {String(lesson.number).padStart(2, "0")}
                      </span>{" "}
                      {lesson.title}
                      <Lock className="ml-auto size-3 shrink-0" aria-hidden />
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </nav>
    </aside>
  );
}
