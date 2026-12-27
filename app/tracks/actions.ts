"use server";

import { createClient } from "@/lib/supabase/server";
import {
  enrollInTrack,
  reactivateEnrollment,
} from "@/lib/tracks/enrollment";

export async function enrollInTrackAction(trackId: string) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) throw new Error("Must be signed in to enroll");
  return enrollInTrack(supabase, userId, trackId);
}

export async function reactivateEnrollmentAction(trackId: string) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) throw new Error("Must be signed in to reactivate");
  return reactivateEnrollment(supabase, userId, trackId);
}
