import { updateOne, findOne, type Store } from "@/lib/db/store";
import type { IdeaState } from "@/lib/db/types";

export type IdeaEvent = "sized" | "needsQuote" | "quoted" | "paid" | "briefApproved" | "generated" | "generationFailed" | "rerun" | "sendBack" | "returned" | "publish";

const NEXT: Record<IdeaEvent, Partial<Record<IdeaState, IdeaState>>> = {
  sized: { describing: "awaiting_payment" },
  needsQuote: { describing: "awaiting_quote", awaiting_payment: "awaiting_quote" },
  quoted: { awaiting_quote: "awaiting_payment", awaiting_payment: "awaiting_payment" },
  paid: { awaiting_payment: "intake" },
  briefApproved: { intake: "generating" },
  generated: { generating: "in_review" },
  generationFailed: { generating: "failed" },
  rerun: { failed: "generating" },
  sendBack: { in_review: "revising" },
  returned: { revising: "in_review" },
  publish: { in_review: "ready" },
};

export function nextState(state: IdeaState, event: IdeaEvent): IdeaState {
  const next = NEXT[event][state];
  if (!next) throw new Error("This idea isn't at that step.");
  return next;
}

/** Only the server moves an idea along. */
export async function moveIdea(store: Store, projectId: string, event: IdeaEvent, now: Date, patch: Record<string, unknown> = {}) {
  const project = await findOne(store, "idea_projects", { id: projectId });
  if (!project) throw new Error("No such idea.");
  return updateOne(store, "idea_projects", { id: projectId, state: project.state }, { ...patch, state: nextState(project.state, event), updated_at: now.toISOString() });
}
