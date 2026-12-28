import { describe, expect, it } from "vitest";

import { buildConfig } from "@/lib/config/registry";
import { decide } from "./throttle";

const config = buildConfig([]);
const now = new Date("2026-06-10T12:00:00Z");
const event = (usd: number, hoursAgo: number) => ({ cost_microusd: usd * 1e6, at: new Date(now.getTime() - hoursAgo * 3_600_000).toISOString() });

describe("throttle", () => {
  it("starts exactly at the cap and rolls off", () => {
    expect(decide([event(0.099, 1)], now, config, true).throttled).toBe(false);
    expect(decide([event(0.1, 1)], now, config, true).throttled).toBe(true);
    expect(decide([event(0.1, 5)], now, config, true).throttled).toBe(false);
  });
  it("throttles on the weekly cap alone, and not at all with the flag off", () => {
    expect(decide([event(0.5, 30)], now, config, true).throttled).toBe(true);
    expect(decide([event(0.5, 30)], now, config, false).throttled).toBe(false);
  });
  it("allows ten an hour when throttled, then says when", () => {
    const recent = Array.from({ length: 10 }, (_, i) => event(0.05, 0.5 - i * 0.01));
    const result = decide(recent, now, config, true);
    expect([result.allowed, result.nextAt?.toISOString()]).toEqual([false, "2026-06-10T12:30:00.000Z"]);
  });
});
