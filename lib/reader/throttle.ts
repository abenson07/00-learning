/** Rolling spend caps for reader AI. Over a cap, questions slow down; they never stop for good. */
import type { Config } from "@/lib/config/registry";
import type { Row } from "@/lib/db/types";

const HOUR = 3_600_000;
export const READER_PURPOSES = ["ask", "chat"];

export type ThrottleDecision = { allowed: boolean; throttled: boolean; nextAt: Date | null };

export function decide(prior: Pick<Row<"ai_usage_events">, "cost_microusd" | "at">[], now: Date, config: Config, enabled: boolean): ThrottleDecision {
  if (!enabled) return { allowed: true, throttled: false, nextAt: null };
  const within = (ms: number) => prior.filter((e) => now.getTime() - new Date(e.at).getTime() < ms);
  const spent = (ms: number) => within(ms).reduce((n, e) => n + (e.cost_microusd ?? 0), 0);
  const throttled = spent(5 * HOUR) >= config.readerCapUsdPer5Hours * 1e6 || spent(7 * 24 * HOUR) >= config.readerCapUsdPerWeek * 1e6;
  if (!throttled) return { allowed: true, throttled, nextAt: null };
  const recent = within(HOUR).map((e) => new Date(e.at).getTime()).sort((a, b) => a - b);
  if (recent.length < config.readerAiThrottledPerHour) return { allowed: true, throttled, nextAt: null };
  return { allowed: false, throttled, nextAt: new Date(recent[recent.length - config.readerAiThrottledPerHour] + HOUR) };
}
