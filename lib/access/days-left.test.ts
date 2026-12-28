import { describe, expect, it } from "vitest";

import { daysLeftLabel } from "./days-left";

const now = new Date("2026-06-01T12:00:00Z");

describe("days left", () => {
  it("rounds partial days up", () => expect(daysLeftLabel("2026-06-03T13:00:00Z", now)).toBe("3 days left"));
  it("reads 1 day left on the last day", () => expect(daysLeftLabel("2026-06-01T13:00:00Z", now)).toBe("1 day left"));
  it("shows nothing for lifetime or ended", () => {
    expect(daysLeftLabel(null, now)).toBeNull();
    expect(daysLeftLabel(now.toISOString(), now)).toBeNull();
  });
});
