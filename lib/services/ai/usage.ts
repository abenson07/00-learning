import type { Config } from "@/lib/config/registry";
import { insertOne, updateOne, type Store } from "@/lib/db/store";
import type { Usage } from "./types";

/** The provider's cost if reported, otherwise tokens at the price in settings. */
export function costMicroUsd(usage: Usage, config: Config): number | null {
  if (usage.costUsd !== null) return Math.round(usage.costUsd * 1_000_000);
  if (!usage.tokensIn && !usage.tokensOut) return null;
  return Math.round(usage.tokensIn * config.modelPriceInPerMillionUsd + usage.tokensOut * config.modelPriceOutPerMillionUsd);
}

export type UsageContext = { userId: string | null; purpose: string; projectId?: string | null; now: Date };

export async function recordUsage(store: Store, config: Config, usage: Usage, { userId, purpose, projectId = null, now }: UsageContext, reservationId?: string) {
  const row = {
    user_id: userId, purpose, model: usage.model, tokens_in: usage.tokensIn, tokens_out: usage.tokensOut,
    cost_microusd: costMicroUsd(usage, config), project_id: projectId, pending: false,
  };
  return reservationId ? updateOne(store, "ai_usage_events", { id: reservationId }, row) : insertOne(store, "ai_usage_events", { ...row, at: now.toISOString() });
}
