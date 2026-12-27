"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  enrollInTrackAction,
  reactivateEnrollmentAction,
} from "@/app/tracks/actions";
import type { TrackEnrollmentStatus } from "@/lib/tracks/types";

type EnrollButtonProps = {
  trackId: string;
  trackSlug: string;
  status: TrackEnrollmentStatus | null;
  /** Deep link for Continue/Review when enrollment exists. Falls back to track detail page. */
  continueHref?: string;
};

export function EnrollButton({ trackId, trackSlug, status, continueHref }: EnrollButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const buttonClass =
    "inline-flex items-center justify-center rounded-md bg-foreground px-5 py-2.5 text-sm font-semibold text-background shadow-sm transition-opacity hover:opacity-90 disabled:opacity-60";
  const linkClass =
    "inline-flex items-center justify-center rounded-md border border-border bg-card px-5 py-2.5 text-sm font-semibold text-foreground shadow-sm transition-colors hover:bg-muted";

  if (status === null) {
    return (
      <button
        disabled={isPending}
        onClick={() => {
          startTransition(async () => {
            await enrollInTrackAction(trackId);
            router.refresh();
          });
        }}
        className={buttonClass}
      >
        {isPending ? "Enrolling…" : "Start Track"}
      </button>
    );
  }

  const fallbackHref = `/tracks/${trackSlug}`;

  if (status === "active") {
    return (
      <Link href={continueHref ?? fallbackHref} className={linkClass}>
        Continue
      </Link>
    );
  }

  if (status === "lapsed") {
    return (
      <button
        disabled={isPending}
        onClick={() => {
          startTransition(async () => {
            await reactivateEnrollmentAction(trackId);
            router.refresh();
          });
        }}
        className={buttonClass}
      >
        {isPending ? "Reactivating…" : "Reactivate"}
      </button>
    );
  }

  return (
    <Link href={continueHref ?? fallbackHref} className={linkClass}>
      Review Track
    </Link>
  );
}
