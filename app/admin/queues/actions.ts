"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth/get-current-profile";
import { createClient } from "@/lib/supabase/server";

export async function resolveQueueItem(itemId: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("content_queue_items")
    .update({ status: "resolved" })
    .eq("id", itemId);
  if (error) throw error;
  revalidatePath("/admin/queues");
}

export async function dismissQueueItem(itemId: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("content_queue_items")
    .update({ status: "dismissed" })
    .eq("id", itemId);
  if (error) throw error;
  revalidatePath("/admin/queues");
}
