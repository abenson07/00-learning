import { updateOne, findOne, type Store } from "@/lib/db/store";
import type { Criterion } from "@/lib/curriculum/lesson-plan-data";

export type CriterionChange = { userId: string; trackId: string; lessonId: string; criterion: Criterion; on: boolean; report?: string; now: Date };

/** A report-back criterion needs its report before it can be ticked. */
export async function setCriterion(store: Store, { userId, trackId, lessonId, criterion, on, report, now }: CriterionChange) {
  const key = { user_id: userId, track_id: trackId, lesson_id: lessonId, criterion_id: criterion.id };
  const existing = await findOne(store, "criterion_progress", key);
  const text = report?.trim() || existing?.report_text || null;
  if (on && criterion.kind === "report_back" && !text) throw new Error("Add your report before ticking this.");
  const patch = { ticked_at: on ? now.toISOString() : null, report_text: text };
  if (existing) await updateOne(store, "criterion_progress", key, patch);
  else await store.insert("criterion_progress", [{ ...key, ...patch }]);
}
