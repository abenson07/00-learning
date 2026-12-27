"use server";

import { redirect } from "next/navigation";

import { generateTrackContentBatch } from "@/lib/content-gen/generate-batch";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/get-current-profile";

export async function generateBatchAction(trackId: string, formData: FormData) {
  const admin = await requireAdmin();
  const topicBrief = formData.get("topicBrief");
  if (!topicBrief || typeof topicBrief !== "string" || !topicBrief.trim()) {
    throw new Error("topicBrief is required");
  }

  const supabase = await createClient();

  const { data: batch, error: batchError } = await supabase
    .from("content_batches")
    .insert({
      track_id: trackId,
      status: "generating",
      topic_brief: topicBrief.trim(),
      created_by: admin.id,
    })
    .select("id")
    .single();

  if (batchError || !batch) {
    throw new Error(batchError?.message ?? "Failed to create batch");
  }

  const items = await generateTrackContentBatch(topicBrief.trim());

  const rows = items.map((item) => ({
    batch_id: batch.id,
    item_type: item.type,
    draft_content: item.content,
    position: item.position,
    review_status: "pending" as const,
  }));

  const { error: itemsError } = await supabase
    .from("content_batch_items")
    .insert(rows);

  if (itemsError) {
    throw new Error(itemsError.message);
  }

  await supabase
    .from("content_batches")
    .update({ status: "ready_for_review" })
    .eq("id", batch.id);

  redirect(`/admin/batches/${batch.id}`);
}
