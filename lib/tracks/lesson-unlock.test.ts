import { describe, expect, it } from "vitest";

import type { CurriculumLesson } from "@/lib/curriculum/lesson-plan-data";
import { getLessonUnlockState } from "./lesson-unlock";

const lesson = (n: number) => ({ id: `l${n}`, number: n, steps: [{ number: 1 }] }) as unknown as CurriculumLesson;

describe("step based unlock", () => {
  it("opens lesson 1 and locks lesson 2", () => {
    const s = getLessonUnlockState([lesson(1), lesson(2)], new Map());
    expect([s.get("l1"), s.get("l2")]).toEqual(["unlocked", "locked"]);
  });
  it("opens lesson 2 once lesson 1 is complete", () => {
    const s = getLessonUnlockState([lesson(1), lesson(2)], new Map([["l1", new Set([1])]]));
    expect(s.get("l2")).toBe("unlocked");
  });
});
