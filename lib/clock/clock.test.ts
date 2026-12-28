import { describe, expect, it } from "vitest";

import { addDays, clockFor, fixedClock, simulatedClock, systemClock } from "./index";

describe("clock", () => {
  it("moves now forward by the offset", () => {
    const clock = simulatedClock(86_400_000, fixedClock("2027-01-01T00:00:00Z"));
    expect(clock.now().toISOString()).toBe("2027-01-02T00:00:00.000Z");
  });
  it("ignores the offset in production", () => expect(clockFor(5000, "production")).toBe(systemClock));
  it("adds days", () => expect(addDays(new Date("2027-01-01T00:00:00Z"), 42).toISOString()).toContain("2027-02-12"));
});
