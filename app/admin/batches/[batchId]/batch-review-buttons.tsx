"use client";

import { useTransition } from "react";

import { applyFeedbackToBatch } from "./actions";
import { publishBatchAction } from "./publish-action";

export function ApplyToAllButton({
  batchId,
  status,
  feedback,
}: {
  batchId: string;
  status: "approved" | "rejected";
  feedback: string | null;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await applyFeedbackToBatch(batchId, { status, feedback });
        })
      }
      className="rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50"
    >
      {pending
        ? "Applying…"
        : `Apply this decision to all remaining pending items (${status})`}
    </button>
  );
}

export function PublishButton({ batchId }: { batchId: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await publishBatchAction(batchId);
        })
      }
      className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
    >
      {pending ? "Publishing…" : "Publish batch"}
    </button>
  );
}
