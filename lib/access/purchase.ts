/**
 * Buying: one purchase, one enrollment per course and the course flags, all or nothing.
 * A connected database does it in one function; the memory store writes only after every check passes.
 */
import { findOne, insertOne, type Store } from "@/lib/db/store";
import type { Row } from "@/lib/db/types";
import { getPayment } from "@/lib/services/payment";
import { bundleTotal } from "./bundle";
import { effectiveStatus, expiryFor } from "./rules";

export type PurchaseInput = {
  userId: string;
  trackIds: string[];
  idempotencyKey: string;
  now: Date;
  discountPercent: number;
  allowBundle: boolean;
};

export async function purchaseCourses(store: Store, input: PurchaseInput): Promise<Row<"purchases">> {
  const { userId, now } = input;
  const trackIds = [...new Set(input.trackIds)];
  const previous = await findOne(store, "purchases", { user_id: userId, idempotency_key: input.idempotencyKey });
  if (previous) return previous;
  if (trackIds.length === 0) throw new Error("Pick a course first.");
  if (trackIds.length > 1 && !input.allowBundle) throw new Error("Courses are bought one at a time.");

  const [tracks, enrollments] = await Promise.all([
    store.find("tracks", { where: { id: trackIds, is_published: true } }),
    store.find("track_enrollments", { where: { user_id: userId } }),
  ]);
  if (tracks.length !== trackIds.length) throw new Error("That course isn't available.");
  for (const track of tracks) {
    if (track.owner_user_id && track.owner_user_id !== userId) throw new Error("That course isn't available.");
    const existing = enrollments.find((e) => e.track_id === track.id);
    if (existing && effectiveStatus(existing, now) !== "lapsed") throw new Error(`You already have ${track.title}.`);
  }
  const { total, discount } = bundleTotal(tracks.map((t) => t.price_cents), input.discountPercent);
  const { receiptId } = await getPayment().checkout({ totalCents: total, idempotencyKey: input.idempotencyKey });
  const row = {
    user_id: userId, items: tracks.map((t) => t.slug), price_cents: total, discount_percent: discount, offering: null,
    receipt_id: receiptId, idempotency_key: input.idempotencyKey,
  };
  if (store.rpc) {
    return (await store.rpc("purchase_courses", {
      p_user: userId, p_track_ids: trackIds, p_price_cents: total, p_discount: discount,
      p_receipt: row.receipt_id, p_key: input.idempotencyKey, p_now: now.toISOString(),
    })) as Row<"purchases">;
  }

  const purchase = await insertOne(store, "purchases", { ...row, created_at: now.toISOString() });
  for (const track of tracks) {
    const lapsed = enrollments.find((e) => e.track_id === track.id);
    // Buying again opens a fresh window straight away and keeps all the work.
    const expires = lapsed ? (expiryFor(now, lapsed.access_days_override, track.access_duration_days)?.toISOString() ?? null) : null;
    await store.upsert("track_enrollments", [{
      user_id: userId, track_id: track.id, purchase_id: purchase.id, source: "purchase",
      status: lapsed ? "active" : "unstarted", started_at: lapsed ? now.toISOString() : null, expires_at: expires,
    }], ["user_id", "track_id"]);
    await store.upsert("user_flags", [{ user_id: userId, key: `course:${track.slug}`, value: true, source: "purchase", expires_at: expires, set_at: now.toISOString() }], ["user_id", "key"]);
  }
  return purchase;
}
