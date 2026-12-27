"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth/get-current-profile";
import { createClient } from "@/lib/supabase/server";

export async function updateTrackAccessDuration(
  trackId: string,
  days: number | null,
) {
  await requireAdmin();

  if (days !== null) {
    if (!Number.isInteger(days) || days <= 0) {
      throw new Error("Access duration must be a positive integer or null");
    }
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("tracks")
    .update({ access_duration_days: days })
    .eq("id", trackId);

  if (error) throw error;
  revalidatePath("/admin/tracks");
}
