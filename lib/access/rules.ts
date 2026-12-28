/** A course's own clock. It starts when the learner starts the course, never at purchase. */
import { addDays } from "@/lib/clock";
import type { EnrollmentStatus, Row } from "@/lib/db/types";

export type AccessEvent = "start" | "previousCompleted" | "complete" | "expire" | "buyAgain";

const TRANSITIONS: Record<AccessEvent, Partial<Record<EnrollmentStatus, EnrollmentStatus>>> = {
  start: { unstarted: "active" },
  previousCompleted: { queued: "unstarted" },
  complete: { active: "completed" },
  expire: { active: "lapsed", completed: "lapsed" },
  buyAgain: { lapsed: "active" },
};

export function transition(status: EnrollmentStatus, event: AccessEvent): EnrollmentStatus {
  const next = TRANSITIONS[event][status];
  if (!next) throw new Error(`A ${status} course can't ${event}.`);
  return next;
}

/** null means the access never ends. */
export function expiryFor(startedAt: Date, overrideDays: number | null, courseDays: number | null): Date | null {
  const days = overrideDays ?? courseDays;
  return days === null ? null : addDays(startedAt, days);
}

export function effectiveStatus(e: Pick<Row<"track_enrollments">, "status" | "expires_at">, now: Date): EnrollmentStatus {
  if ((e.status === "active" || e.status === "completed") && e.expires_at && new Date(e.expires_at).getTime() <= now.getTime()) {
    return "lapsed";
  }
  return e.status;
}

export const canRead = (status: EnrollmentStatus) => status === "active" || status === "completed";
