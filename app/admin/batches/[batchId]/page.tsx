import { notFound } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import type { DraftArticleContent, DraftLessonContent } from "@/lib/content-gen/types";
import { ApplyToAllButton, PublishButton } from "./batch-review-buttons";
import { reviewBatchItem } from "./actions";

type BatchItem = {
  id: string;
  item_type: "lesson" | "article";
  draft_content: DraftLessonContent | DraftArticleContent;
  review_status: "pending" | "approved" | "rejected";
  reviewer_feedback: string | null;
  position: number;
};

type Batch = {
  id: string;
  topic_brief: string;
  status: "pending" | "generating" | "ready_for_review" | "approved" | "rejected";
  track_id: string | null;
  created_at: string;
};

async function submitItemReview(itemId: string, formData: FormData) {
  "use server";
  const rawStatus = formData.get("reviewStatus");
  if (rawStatus !== "approved" && rawStatus !== "rejected") {
    throw new Error("Invalid review status");
  }
  const feedbackRaw = formData.get("feedback");
  const feedback =
    typeof feedbackRaw === "string" && feedbackRaw.trim() ? feedbackRaw.trim() : null;
  await reviewBatchItem(itemId, { status: rawStatus, feedback });
}

function ItemPreview({ item }: { item: BatchItem }) {
  if (item.item_type === "lesson") {
    const draft = item.draft_content as DraftLessonContent;
    return (
      <div className="mt-3 space-y-3 text-sm">
        <div>
          <span className="font-medium">Phase:</span> {draft.phase}
        </div>
        <div>
          <span className="font-medium">Subtitle:</span> {draft.subtitle}
        </div>
        <div>
          <span className="font-medium">Goal:</span> {draft.goal}
        </div>
        <div>
          <span className="font-medium">Steps:</span> {draft.steps?.length ?? 0}
        </div>
        {(draft.acceptance_criteria?.length ?? 0) > 0 && (
          <div>
            <p className="font-medium">Acceptance criteria:</p>
            <ul className="mt-1 list-disc pl-5 space-y-1">
              {draft.acceptance_criteria.map((c, i) => (
                <li key={i}>{typeof c === "string" ? c : c.text}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  const draft = item.draft_content as DraftArticleContent;
  return (
    <div className="mt-3 space-y-3 text-sm">
      <div>
        <span className="font-medium">Category:</span> {draft.category}
      </div>
      <div>
        <span className="font-medium">Description:</span> {draft.description}
      </div>
      {draft.content && (
        <div>
          <p className="font-medium">Content preview:</p>
          <p className="mt-1 text-muted-foreground line-clamp-4 whitespace-pre-wrap">
            {draft.content.slice(0, 600)}
            {draft.content.length > 600 ? "…" : ""}
          </p>
        </div>
      )}
    </div>
  );
}

function ReviewForm({ item }: { item: BatchItem }) {
  const boundAction = submitItemReview.bind(null, item.id);
  return (
    <form action={boundAction} className="mt-4 space-y-3 border-t pt-4">
      <fieldset className="flex flex-wrap gap-4">
        <legend className="mb-1 text-sm font-medium">Decision</legend>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name="reviewStatus" value="approved" required />
          Approved
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name="reviewStatus" value="rejected" required />
          Rejected
        </label>
      </fieldset>
      <label className="flex flex-col gap-1 text-sm">
        Feedback (optional)
        <textarea
          name="feedback"
          rows={3}
          className="rounded-md border border-input bg-background px-3 py-2 text-sm"
          placeholder="Notes for future reference…"
        />
      </label>
      <button
        type="submit"
        className="rounded-md border border-input bg-background px-3 py-1.5 text-sm font-medium hover:bg-muted"
      >
        Submit review
      </button>
    </form>
  );
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    pending: "bg-gray-100 text-gray-700",
    approved: "bg-green-100 text-green-700",
    rejected: "bg-red-100 text-red-700",
  };
  return (
    <span
      className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${colors[status] ?? "bg-gray-100 text-gray-700"}`}
    >
      {status}
    </span>
  );
}

export default async function BatchReviewPage({
  params,
}: {
  params: Promise<{ batchId: string }>;
}) {
  const { batchId } = await params;
  const supabase = await createClient();

  const { data: rawBatch } = await supabase
    .from("content_batches")
    .select("id, topic_brief, status, track_id, created_at")
    .eq("id", batchId)
    .maybeSingle();

  if (!rawBatch) notFound();
  const batch = rawBatch as Batch;

  const { data: rawItems } = await supabase
    .from("content_batch_items")
    .select("id, item_type, draft_content, review_status, reviewer_feedback, position")
    .eq("batch_id", batchId)
    .order("position");

  const items = (rawItems ?? []) as BatchItem[];

  const item0 = items.find((i) => i.position === 0);
  const item0Reviewed = item0 !== undefined && item0.review_status !== "pending";
  const pendingItems = items.filter((i) => i.review_status === "pending");
  const allReviewed = items.length > 0 && pendingItems.length === 0;

  const isReviewable =
    batch.status === "ready_for_review" || batch.status === "approved";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Review batch</h1>
        <p className="mt-1 text-sm text-muted-foreground">{batch.topic_brief}</p>
        <p className="mt-2 text-sm">
          Status: <StatusBadge status={batch.status} />
        </p>
      </div>

      {!isReviewable && (
        <p className="rounded-md border p-4 text-sm text-muted-foreground">
          This batch is not yet ready for review (status: {batch.status}).
        </p>
      )}

      {isReviewable && (
        <>
          <ul className="space-y-4">
            {items.map((item) => {
              const title =
                item.item_type === "lesson"
                  ? (item.draft_content as DraftLessonContent).title
                  : (item.draft_content as DraftArticleContent).title;

              return (
                <li key={item.id} className="rounded-md border">
                  <details open={item.position === 0}>
                    <summary className="flex cursor-pointer select-none items-center gap-3 p-4">
                      <span className="inline-flex items-center rounded bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                        {item.item_type}
                      </span>
                      <span className="flex-1 font-medium">{title}</span>
                      <StatusBadge status={item.review_status} />
                    </summary>

                    <div className="border-t px-4 pb-4">
                      <ItemPreview item={item} />

                      {item.reviewer_feedback && (
                        <div className="mt-3 rounded-md bg-muted p-3 text-sm">
                          <span className="font-medium">Feedback: </span>
                          {item.reviewer_feedback}
                        </div>
                      )}

                      {item.review_status === "pending" && <ReviewForm item={item} />}
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>

          <div className="space-y-3 border-t pt-4">
            {item0Reviewed &&
              pendingItems.length > 0 &&
              item0 &&
              item0.review_status !== "pending" && (
                <ApplyToAllButton
                  batchId={batchId}
                  status={item0.review_status}
                  feedback={item0.reviewer_feedback}
                />
              )}

            {allReviewed && batch.status !== "approved" && (
              <PublishButton batchId={batchId} />
            )}

            {batch.status === "approved" && (
              <p className="text-sm text-green-700">
                This batch has been published.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
