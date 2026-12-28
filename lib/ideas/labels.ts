import type { IdeaState } from "@/lib/db/types";

export const IDEA_STATE_LABEL: Record<IdeaState, string> = {
  describing: "Pick a size", awaiting_quote: "Waiting for a price", awaiting_payment: "Ready to pay", intake: "Planning chat",
  generating: "Being built", in_review: "Being reviewed", revising: "Being revised", failed: "Hit a problem", ready: "Ready",
};
