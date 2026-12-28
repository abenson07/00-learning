import { addDays } from "@/lib/clock";
import { findOne, type Store } from "@/lib/db/store";

export type ManualAccess = { userId: string; slug: string; on: boolean; adminId: string; now: Date; days: number; never?: boolean };

/** Turning a course flag on or off by hand. No purchase is written and progress is kept. */
export async function setManualAccess(store: Store, { userId, slug, on, adminId, now, days, never }: ManualAccess) {
  const track = await findOne(store, "tracks", { slug });
  if (!track) throw new Error(`No course called ${slug}.`);
  const expires = on ? (never ? null : addDays(now, days).toISOString()) : now.toISOString();
  const existing = await findOne(store, "track_enrollments", { user_id: userId, track_id: track.id });
  if (on) {
    await store.upsert("track_enrollments", [{
      user_id: userId, track_id: track.id, status: "active", source: existing?.source ?? "manual",
      started_at: existing?.started_at ?? now.toISOString(), expires_at: expires,
    }], ["user_id", "track_id"]);
  } else if (existing) {
    await store.update("track_enrollments", { id: existing.id }, { status: "lapsed", expires_at: expires });
  }
  await store.upsert("user_flags", [{ user_id: userId, key: `course:${slug}`, value: on, source: "manual", expires_at: on ? expires : null, set_by: adminId, set_at: now.toISOString() }], ["user_id", "key"]);
}
