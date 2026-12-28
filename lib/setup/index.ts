import { findOne, type Store } from "@/lib/db/store";

export type SetupInput = {
  levelId: string | null;
  toolIds: string[];
  platformIds: string[];
  byHandIds: string[];
  otherSelected?: boolean;
  otherName?: string;
  skipped?: boolean;
};

/** Saves setup after checking that every id exists and is the right kind of thing. */
export async function saveSetup(store: Store, userId: string, input: SetupInput, now: Date) {
  const [levels, products, proficiencies, existing] = await Promise.all([
    store.find("levels"), store.find("products"), store.find("proficiencies"), findOne(store, "learner_setup", { user_id: userId }),
  ]);
  if (input.skipped) {
    await store.upsert("learner_setup", [{
      user_id: userId, level_id: existing?.level_id ?? null, coding_tool_ids: existing?.coding_tool_ids ?? [], platform_ids: existing?.platform_ids ?? [],
      learn_by_hand_proficiency_ids: existing?.learn_by_hand_proficiency_ids ?? [], other_tool_name: existing?.other_tool_name ?? null, completed_at: now.toISOString(),
    }], ["user_id"]);
    return;
  }
  const kind = (id: string) => products.find((p) => p.id === id)?.kind;
  if (input.levelId && !levels.some((l) => l.id === input.levelId)) throw new Error("Pick a level from the list.");
  if (input.toolIds.some((id) => kind(id) !== "coding_tool")) throw new Error("Pick coding tools from the list.");
  if (input.platformIds.some((id) => kind(id) !== "platform")) throw new Error("Pick platforms from the list.");
  if (input.byHandIds.some((id) => !proficiencies.find((p) => p.id === id)?.learnable_by_hand)) throw new Error("Pick skills from the list.");
  const other = input.otherName?.trim() || null;
  if (input.otherSelected && !other) throw new Error("Name your other tool.");
  await store.upsert("learner_setup", [{
    user_id: userId, level_id: input.levelId, coding_tool_ids: input.toolIds, platform_ids: input.platformIds,
    learn_by_hand_proficiency_ids: input.byHandIds, other_tool_name: input.otherSelected ? other : null, completed_at: now.toISOString(),
  }], ["user_id"]);
}

export function setupFromForm(form: FormData): SetupInput {
  return {
    levelId: String(form.get("level") ?? "") || null,
    toolIds: form.getAll("tool").map(String),
    platformIds: form.getAll("platform").map(String),
    byHandIds: form.getAll("byHand").map(String),
    otherSelected: form.get("other") === "on",
    otherName: String(form.get("otherName") ?? ""),
    skipped: form.get("skip") === "1",
  };
}
