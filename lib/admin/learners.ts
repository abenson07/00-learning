import { setManualAccess } from "@/lib/access/manual";
import { effectiveStatus, expiryFor } from "@/lib/access/rules";
import { addDays, DAY_MS } from "@/lib/clock";
import { findOne, type Store } from "@/lib/db/store";
import { getFlagDefinition, parseFlagKey } from "@/lib/flags/registry";
import type { FlagValue } from "@/lib/flags/resolve";

export type LearnerRow = { id: string; name: string; email: string; course: string | null; status: string; daysLeft: number | null; lastSeen: string | null };

export async function listLearners(store: Store, now: Date, { course = "", sort = "name" } = {}): Promise<LearnerRow[]> {
  const [profiles, enrollments, tracks] = await Promise.all([store.find("profiles", { where: { role: "learner" } }), store.find("track_enrollments"), store.find("tracks")]);
  const rows = profiles.flatMap((p) => {
    const mine = enrollments.filter((e) => e.user_id === p.id && (!course || tracks.find((t) => t.id === e.track_id)?.slug === course));
    const e = mine.find((x) => effectiveStatus(x, now) === "active") ?? mine[0];
    if (course && !e) return [];
    return [{
      id: p.id, name: p.display_name ?? p.email, email: p.email, lastSeen: p.last_seen_at,
      course: tracks.find((t) => t.id === e?.track_id)?.title ?? null,
      status: e ? effectiveStatus(e, now) : "none",
      daysLeft: e?.expires_at ? Math.max(0, Math.ceil((new Date(e.expires_at).getTime() - now.getTime()) / DAY_MS)) : null,
    }];
  });
  // Lifetime and no access sort after any number of days.
  return rows.sort((a, b) => (sort === "days" ? (a.daysLeft ?? Infinity) - (b.daysLeft ?? Infinity) || a.name.localeCompare(b.name) : a.name.localeCompare(b.name)));
}

export type FlagChange = { userId: string; key: string; value: FlagValue; adminId: string; now: Date; expiresInDays: number; never?: boolean };

/** Sets one person's flag by hand. A course flag also creates or ends the enrollment. */
export async function setPersonFlag(store: Store, { userId, key, value, adminId, now, expiresInDays, never }: FlagChange) {
  const definition = getFlagDefinition(key);
  if (parseFlagKey(key)?.prefix === "ab") throw new Error("A/B versions are assigned by the test, not by hand.");
  if (!definition.values.includes(value)) throw new Error("That isn't a value this flag can have.");
  if (!never && expiresInDays <= 0) throw new Error("The expiry has to be in the future.");
  const parsed = parseFlagKey(key);
  if (parsed?.prefix === "course") {
    return setManualAccess(store, { userId, slug: parsed.id, on: value === true, adminId, now, days: expiresInDays, never });
  }
  await store.upsert("user_flags", [{ user_id: userId, key, value, source: "manual", expires_at: never ? null : addDays(now, expiresInDays).toISOString(), set_by: adminId, set_at: now.toISOString() }], ["user_id", "key"]);
}

export const clearPersonFlag = (store: Store, userId: string, key: string) => store.remove("user_flags", { user_id: userId, key });

/** Set how long one person has a course, from their start date (or now). Only this course changes. */
export async function setTiming(store: Store, input: { userId: string; trackId: string; days: number; now: Date }) {
  const { userId, trackId, days, now } = input;
  if (!Number.isInteger(days) || days <= 0) throw new Error("Enter a number of days.");
  const e = await findOne(store, "track_enrollments", { user_id: userId, track_id: trackId });
  const track = await findOne(store, "tracks", { id: trackId });
  if (!e || !track) throw new Error("They don't have that course.");
  const patch: Record<string, unknown> = { access_days_override: days };
  if (e.started_at) {
    const expires = expiryFor(new Date(e.started_at), days, track.access_duration_days)!;
    patch.expires_at = expires.toISOString();
    const done = Boolean(e.completed_at);
    patch.status = expires > now ? (done ? "completed" : "active") : "lapsed";
    await store.update("user_flags", { user_id: userId, key: `course:${track.slug}` }, { value: true, expires_at: expires.toISOString() });
  }
  await store.update("track_enrollments", { id: e.id }, patch);
}
