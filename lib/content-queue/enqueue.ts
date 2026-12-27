import type { SupabaseClient } from "@supabase/supabase-js";

export async function enqueueContentQueueItem(
  supabase: SupabaseClient,
  input: { queueType: "new_topic" | "update_needed"; articleId?: number; topicId?: string; reason: string },
) {
  const { error } = await supabase.from("content_queue_items").insert({
    queue_type: input.queueType,
    article_id: input.articleId ?? null,
    topic_id: input.topicId ?? null,
    reason: input.reason,
  });
  if (error) throw error;
}
