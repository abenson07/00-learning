"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth/get-current-profile";
import { createClient } from "@/lib/supabase/server";

export async function reviewBatchItem(
  itemId: string,
  input: { status: "approved" | "rejected"; feedback: string | null },
) {
  await requireAdmin();
  const supabase = await createClient();

  const { data: item, error: fetchError } = await supabase
    .from("content_batch_items")
    .select("batch_id")
    .eq("id", itemId)
    .single();
  if (fetchError || !item) throw fetchError ?? new Error("Item not found");

  const { error } = await supabase
    .from("content_batch_items")
    .update({ review_status: input.status, reviewer_feedback: input.feedback })
    .eq("id", itemId);
  if (error) throw error;

  revalidatePath(`/admin/batches/${(item as { batch_id: string }).batch_id}`);
}

export async function applyFeedbackToBatch(
  batchId: string,
  input: { status: "approved" | "rejected"; feedback: string | null },
) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("content_batch_items")
    .update({ review_status: input.status, reviewer_feedback: input.feedback })
    .eq("batch_id", batchId)
    .eq("review_status", "pending");
  if (error) throw error;
  revalidatePath(`/admin/batches/${batchId}`);
}
