import type { ContentState } from "@/lib/db/types";

export type ContentEvent = "submit" | "requestChanges" | "returned" | "approve" | "publish" | "supersede" | "edit";

const NEXT: Record<ContentEvent, Partial<Record<ContentState, ContentState>>> = {
  submit: { draft: "in_review" },
  requestChanges: { in_review: "revising" },
  returned: { revising: "in_review" },
  approve: { in_review: "approved" },
  // Publishing is its own step: approval alone never puts anything live.
  publish: { approved: "published" },
  supersede: { published: "superseded" },
  // Editing anything live starts a draft; editing something approved sends it back for review.
  edit: { published: "draft", draft: "draft", in_review: "in_review", approved: "in_review" },
};

export function moveContent(state: ContentState, event: ContentEvent): ContentState {
  const next = NEXT[event][state];
  if (!next) throw new Error(`Something ${state.replace("_", " ")} can't ${event === "requestChanges" ? "be sent back" : event}.`);
  return next;
}
