import type { SupabaseClient } from "@supabase/supabase-js";

import { systemClock } from "@/lib/clock";

import { mapTrackEnrollment } from "@/lib/tracks/map-track";
import type { TrackEnrollment } from "@/lib/tracks/types";

export async function enrollInTrack(
  supabase: SupabaseClient,
  userId: string,
  trackId: string,
): Promise<TrackEnrollment> {
  const { data: track, error: trackError } = await supabase
    .from("tracks")
    .select("access_duration_days")
    .eq("id", trackId)
    .single();
  if (trackError) throw trackError;

  const expiresAt =
    track.access_duration_days != null
      ? new Date(
          systemClock.now().getTime() + track.access_duration_days * 24 * 60 * 60 * 1000,
        ).toISOString()
      : null;

  const { data, error } = await supabase
    .from("track_enrollments")
    .upsert(
      { user_id: userId, track_id: trackId, expires_at: expiresAt },
      { onConflict: "user_id,track_id", ignoreDuplicates: true },
    )
    .select()
    .single();

  if (error && error.code !== "23505") throw error;

  if (!data) {
    const { data: existing, error: fetchError } = await supabase
      .from("track_enrollments")
      .select()
      .eq("user_id", userId)
      .eq("track_id", trackId)
      .single();
    if (fetchError) throw fetchError;
    return mapTrackEnrollment(existing);
  }

  return mapTrackEnrollment(data);
}

export async function listActiveEnrollments(
  supabase: SupabaseClient,
  userId: string,
): Promise<TrackEnrollment[]> {
  const { data, error } = await supabase
    .from("track_enrollments")
    .select()
    .eq("user_id", userId)
    .eq("status", "active")
    .order("enrolled_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapTrackEnrollment);
}

export async function getEnrollmentForTrack(
  supabase: SupabaseClient,
  userId: string,
  trackId: string,
): Promise<TrackEnrollment | null> {
  const { data, error } = await supabase
    .from("track_enrollments")
    .select()
    .eq("user_id", userId)
    .eq("track_id", trackId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  if (
    data.status === "active" &&
    data.expires_at &&
    new Date(data.expires_at) < systemClock.now()
  ) {
    const { data: updated, error: updateError } = await supabase
      .from("track_enrollments")
      .update({ status: "lapsed" })
      .eq("id", data.id)
      .eq("status", "active")
      .select()
      .maybeSingle();
    if (updateError) throw updateError;
    return mapTrackEnrollment(updated ?? { ...data, status: "lapsed" });
  }

  return mapTrackEnrollment(data);
}

export async function reactivateEnrollment(
  supabase: SupabaseClient,
  userId: string,
  trackId: string,
): Promise<TrackEnrollment> {
  const { data: track, error: trackError } = await supabase
    .from("tracks")
    .select("access_duration_days")
    .eq("id", trackId)
    .single();
  if (trackError) throw trackError;

  const expiresAt =
    track.access_duration_days != null
      ? new Date(
          systemClock.now().getTime() + track.access_duration_days * 24 * 60 * 60 * 1000,
        ).toISOString()
      : null;

  const { data, error } = await supabase
    .from("track_enrollments")
    .update({ status: "active", expires_at: expiresAt })
    .eq("user_id", userId)
    .eq("track_id", trackId)
    .select()
    .single();
  if (error) throw error;
  return mapTrackEnrollment(data);
}
