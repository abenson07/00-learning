"use server";

import { revalidatePath } from "next/cache";

import { enqueueContentQueueItem } from "@/lib/content-queue/enqueue";
import { requireAdmin } from "@/lib/auth/get-current-profile";
import { createClient } from "@/lib/supabase/server";

export async function flagArticleForUpdate(articleId: number, reason: string) {
  await requireAdmin();
  const supabase = await createClient();
  await enqueueContentQueueItem(supabase, { queueType: "update_needed", articleId, reason });
}

export async function updateArticleDerivedFrom(
  articleId: number,
  derivedFromArticleId: number | null,
) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("article")
    .update({ derived_from_article_id: derivedFromArticleId })
    .eq("id", articleId);
  if (error) throw error;
  revalidatePath("/admin/articles");
}

export async function updateArticleClassification(
  articleId: number,
  input: { categoryId: string | null; productId: string | null },
) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("article")
    .update({
      category_id: input.categoryId,
      product_id: input.productId,
    })
    .eq("id", articleId);
  if (error) throw error;
  revalidatePath("/admin/articles");
}
