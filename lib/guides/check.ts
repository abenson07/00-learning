/** Compares a guide's pages with their baseline and queues anything that changed. */
import { addDays } from "@/lib/clock";
import { findOne, insertOne, updateOne, type Store } from "@/lib/db/store";
import type { Row } from "@/lib/db/types";
import type { GuidanceChecker } from "@/lib/services/guidance";

export function isDue(guide: Pick<Row<"guides">, "last_checked_at">, now: Date, everyDays: number) {
  return !guide.last_checked_at || addDays(new Date(guide.last_checked_at), everyDays) <= now;
}

/** Steps in published courses that point at this guide. */
export async function stepsUsing(store: Store, guideId: string): Promise<string[]> {
  const tracks = await store.find("tracks", { where: { is_published: true } });
  const out: string[] = [];
  for (const track of tracks) {
    const version = track.published_version_id ? await findOne(store, "lesson_plan_versions", { id: track.published_version_id }) : null;
    for (const lesson of version?.content.lessons ?? []) {
      for (const step of lesson.steps) if (step.guide_ids?.includes(guideId)) out.push(`${track.title}, lesson ${lesson.number}, step ${step.number}`);
    }
  }
  return out;
}

export async function checkGuide(store: Store, checker: GuidanceChecker, guide: Row<"guides">, now: Date) {
  let status: Row<"guides">["status"] = "current";
  for (const url of guide.watched_urls) {
    let reason: string;
    try {
      const snapshot = await checker.snapshot(url);
      const baseline = await findOne(store, "guide_snapshots", { guide_id: guide.id, url, is_baseline: true });
      if (!baseline) {
        await insertOne(store, "guide_snapshots", { guide_id: guide.id, url, text_hash: snapshot.hash, text: snapshot.text, taken_at: now.toISOString(), is_baseline: true });
        continue;
      }
      const same = baseline.text_hash === snapshot.hash || baseline.text === snapshot.text;
      if (same) continue;
      await insertOne(store, "guide_snapshots", { guide_id: guide.id, url, text_hash: snapshot.hash, text: snapshot.text, taken_at: now.toISOString(), is_baseline: false });
      status = "changed";
      const steps = await stepsUsing(store, guide.id);
      reason = `${guide.name} changed. Used in: ${steps.join("; ") || "no published step"}.`;
    } catch (error) {
      if (status !== "changed") status = "couldnt_check";
      reason = `${guide.name} couldn't be checked: ${(error as Error).message}`;
    }
    const open = await findOne(store, "content_queue_items", { guide_id: guide.id, url, status: ["open", "in_progress"] as never });
    if (!open) await insertOne(store, "content_queue_items", { queue_type: "update_needed", guide_id: guide.id, url, reason, created_at: now.toISOString() });
  }
  await updateOne(store, "guides", { id: guide.id }, { status, last_checked_at: now.toISOString() });
  return status;
}

export async function checkDueGuides(store: Store, checker: GuidanceChecker, now: Date, everyDays: number) {
  const due = (await store.find("guides")).filter((g) => isDue(g, now, everyDays));
  for (const guide of due) await checkGuide(store, checker, guide, now);
  return due.length;
}

/** The newest page text becomes the baseline and the queue items close. */
export async function markCurrent(store: Store, guideId: string, now: Date) {
  const guide = await findOne(store, "guides", { id: guideId });
  if (!guide) throw new Error("No such guide.");
  for (const url of guide.watched_urls) {
    const [latest] = await store.find("guide_snapshots", { where: { guide_id: guideId, url }, orderBy: "taken_at", desc: true, limit: 1 });
    if (!latest) continue;
    await store.update("guide_snapshots", { guide_id: guideId, url }, { is_baseline: false });
    await store.update("guide_snapshots", { id: latest.id }, { is_baseline: true });
  }
  await store.update("content_queue_items", { guide_id: guideId, status: ["open", "in_progress"] as never }, { status: "resolved" });
  await updateOne(store, "guides", { id: guideId }, { status: "current", last_checked_at: now.toISOString() });
}
