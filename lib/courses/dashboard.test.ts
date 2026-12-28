import { describe, expect, it } from "vitest";

import { currentCourse, nextStep } from "./dashboard";
import type { Course } from "./queries";

const course = (id: string, state: string) =>
  ({ track: { id }, state, enrollment: { started_at: "2026-01-01" }, lessons: [{ id: "l1", steps: [{ id: "s1" }, { id: "s2" }] }] }) as unknown as Course;

describe("dashboard", () => {
  it("picks the most recently used active course", () => {
    expect(currentCourse([course("a", "active"), course("b", "active")], new Map([["b", "2026-03-01"]]))?.track.id).toBe("b");
  });
  it("points at the first unticked step", () => expect(nextStep(course("a", "active"), new Set(), new Set(["s1"]))?.step?.id).toBe("s2"));
});
