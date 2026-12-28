import Link from "next/link";

import { cardClass } from "@/components/layout/learner-shell";
import { Badge } from "@/components/ui/badge";
import { accessLabel, formatPrice, type Course, type CourseState } from "@/lib/courses/queries";

export const STATE_LABEL: Record<CourseState, string | null> = {
  none: null, unstarted: "Not started", queued: "Up next", active: "In progress", completed: "Finished", lapsed: "Access ended",
};

export function CourseCard({ course, href }: { course: Course; href?: string }) {
  const { track, lessons, state } = course;
  return (
    <Link href={href ?? `/courses/${track.slug}`} className={`${cardClass} flex min-w-0 flex-col gap-3 transition-shadow hover:shadow-md`}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold leading-snug">{track.title}</h3>
        {STATE_LABEL[state] && <Badge variant="secondary">{STATE_LABEL[state]}</Badge>}
      </div>
      <p className="flex-1 text-sm text-muted-foreground">{track.summary}</p>
      <p className="text-xs text-muted-foreground">
        {[`${lessons.length} lessons`, accessLabel(track.access_duration_days), state === "none" ? formatPrice(track.price_cents) : null].filter(Boolean).join(" · ")}
      </p>
    </Link>
  );
}
