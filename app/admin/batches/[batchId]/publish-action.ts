"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth/get-current-profile";
import { createClient } from "@/lib/supabase/server";
import type { LessonPlanContent } from "@/lib/curriculum/lesson-plan-data";
import type { DraftArticleContent, DraftLessonContent } from "@/lib/content-gen/types";

type BatchItem = {
  id: string;
  item_type: "lesson" | "article";
  draft_content: unknown;
  review_status: "pending" | "approved" | "rejected";
  position: number;
};

export async function publishBatchAction(batchId: string) {
  await requireAdmin();
  const supabase = await createClient();

  const { data: batch, error: batchError } = await supabase
    .from("content_batches")
    .select("id, track_id, status")
    .eq("id", batchId)
    .single();
  if (batchError || !batch) throw batchError ?? new Error("Batch not found");

  const { data: rawItems, error: itemsError } = await supabase
    .from("content_batch_items")
    .select("id, item_type, draft_content, review_status, position")
    .eq("batch_id", batchId)
    .order("position");
  if (itemsError) throw itemsError;
  if (!rawItems) throw new Error("No items found");

  const items = rawItems as BatchItem[];

  const pendingCount = items.filter((i) => i.review_status === "pending").length;
  if (pendingCount > 0) {
    throw new Error(
      `${pendingCount} item(s) are still pending review. Review all items before publishing.`,
    );
  }

  const batchTyped = batch as { id: string; track_id: string | null; status: string };

  const approvedLessons = items.filter(
    (i) => i.item_type === "lesson" && i.review_status === "approved",
  );
  const approvedArticles = items.filter(
    (i) => i.item_type === "article" && i.review_status === "approved",
  );

  let trackSlug: string | null = null;

  if (batchTyped.track_id) {
    const { data: trackData } = await supabase
      .from("tracks")
      .select("slug")
      .eq("id", batchTyped.track_id)
      .maybeSingle();
    trackSlug = (trackData as { slug: string } | null)?.slug ?? null;
  }

  if (approvedLessons.length > 0 && batchTyped.track_id) {
    const { data: lessonPlan, error: lpError } = await supabase
      .from("lesson_plans")
      .select("slug, content")
      .eq("track_id", batchTyped.track_id)
      .maybeSingle();
    if (lpError) throw lpError;

    if (lessonPlan) {
      const plan = lessonPlan as { slug: string; content: LessonPlanContent };
      const existingLessons = plan.content?.lessons ?? [];
      let nextNumber = existingLessons.length + 1;
      const newLessons = [...existingLessons];
      for (const item of approvedLessons) {
        const draft = item.draft_content as DraftLessonContent;
        newLessons.push({ ...draft, number: nextNumber++ });
      }
      const newContent: LessonPlanContent = { ...plan.content, lessons: newLessons };
      const { error: updateError } = await supabase
        .from("lesson_plans")
        .update({ content: newContent })
        .eq("slug", plan.slug);
      if (updateError) throw updateError;
    }
  }

  if (approvedArticles.length > 0) {
    const articleRows = approvedArticles.map((item) => {
      const draft = item.draft_content as DraftArticleContent;
      return {
        article_name: draft.title,
        article_description: draft.description,
        article_category: draft.category,
        article_content: draft.content,
      };
    });
    const { error: articleError } = await supabase.from("article").insert(articleRows);
    if (articleError) throw articleError;
  }

  const { error: statusError } = await supabase
    .from("content_batches")
    .update({ status: "approved" })
    .eq("id", batchId);
  if (statusError) throw statusError;

  revalidatePath(`/admin/batches/${batchId}`);
  revalidatePath("/admin/batches");
  if (trackSlug) {
    revalidatePath(`/tracks/${trackSlug}`);
  }
}
