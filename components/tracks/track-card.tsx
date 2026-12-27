import Link from "next/link";

import { cn } from "@/lib/utils";
import type { TrackWithLessonCount } from "@/lib/tracks/fetch-tracks";

function accessLabel(accessDurationDays: number | null): string {
  return accessDurationDays == null
    ? "Lifetime access"
    : `${accessDurationDays}-day access`;
}

export function TrackCard({ track }: { track: TrackWithLessonCount }) {
  return (
    <Link
      href={`/tracks/${track.slug}`}
      prefetch={false}
      className={cn(
        "flex min-h-[140px] min-w-0 flex-col rounded-2xl border border-border bg-card p-4 shadow-sm transition-[transform,box-shadow] sm:p-5",
        "hover:border-sage/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2 focus-visible:ring-offset-background",
      )}
    >
      <div className="min-w-0 flex-1 space-y-1.5">
        <h3 className="text-balance font-bold leading-snug tracking-tight text-foreground">
          {track.title}
        </h3>
        {track.description ? (
          <p className="line-clamp-2 text-sm font-normal leading-snug text-muted-foreground">
            {track.description}
          </p>
        ) : null}
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1.5 text-xs font-medium text-foreground">
          <span className="size-2 shrink-0 rounded-full bg-sage" aria-hidden />
          {track.lessonCount} {track.lessonCount === 1 ? "lesson" : "lessons"}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1.5 text-xs font-medium text-foreground">
          {accessLabel(track.accessDurationDays)}
        </span>
      </div>
    </Link>
  );
}
