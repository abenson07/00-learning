import { findOne, updateOne, type Store } from "@/lib/db/store";
import type { Row } from "@/lib/db/types";
import { expiryFor, transition } from "./rules";

/** Starting begins this course's own clock. Starting twice keeps the first date. */
export async function startCourse(store: Store, userId: string, trackId: string, now: Date): Promise<Row<"track_enrollments">> {
  const enrollment = await findOne(store, "track_enrollments", { user_id: userId, track_id: trackId });
  if (!enrollment) throw new Error("You don't have this course.");
  if (enrollment.status === "active" || enrollment.status === "completed") return enrollment;
  if (enrollment.status === "queued") throw new Error("Finish the course before this one first.");
  const track = (await findOne(store, "tracks", { id: trackId }))!;
  const expires = expiryFor(now, enrollment.access_days_override, track.access_duration_days)?.toISOString() ?? null;
  const updated = await updateOne(store, "track_enrollments", { id: enrollment.id }, {
    status: transition(enrollment.status, "start"), started_at: now.toISOString(), expires_at: expires,
  });
  await store.update("user_flags", { user_id: userId, key: `course:${track.slug}` }, { expires_at: expires });
  return updated;
}
