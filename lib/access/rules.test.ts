import { describe, expect, it } from "vitest";

import { effectiveStatus, expiryFor, transition, type AccessEvent } from "./rules";
import type { EnrollmentStatus } from "@/lib/db/types";

const statuses: EnrollmentStatus[] = ["unstarted", "queued", "active", "completed", "lapsed"];
const allowed: Record<string, string> = {
  "unstarted start": "active", "queued previousCompleted": "unstarted", "active complete": "completed",
  "active expire": "lapsed", "completed expire": "lapsed", "lapsed buyAgain": "active",
};
const events: AccessEvent[] = ["start", "previousCompleted", "complete", "expire", "buyAgain"];
const start = new Date("2026-01-01T00:00:00Z");

describe("access rules", () => {
  it("allows exactly the listed transitions", () => {
    for (const s of statuses) for (const e of events) {
      const want = allowed[`${s} ${e}`];
      if (want) expect(transition(s, e)).toBe(want);
      else expect(() => transition(s, e)).toThrow();
    }
  });
  it("treats expiry exactly now as lapsed", () => {
    expect(effectiveStatus({ status: "active", expires_at: start.toISOString() }, start)).toBe("lapsed");
  });
  it("prefers the override and never lapses with no length", () => {
    expect(expiryFor(start, 10, 42)?.toISOString()).toBe("2026-01-11T00:00:00.000Z");
    expect(expiryFor(start, null, null)).toBeNull();
    expect(effectiveStatus({ status: "active", expires_at: null }, start)).toBe("active");
  });
});
