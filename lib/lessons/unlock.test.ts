import { describe, expect, it } from "vitest";

import { lessonStates, meetsBar } from "./unlock";

const lessons = [{ id: "a", number: 1 }, { id: "b", number: 2 }, { id: "c", number: 3 }];

describe("unlock rules", () => {
  it("opens lesson 1 on start", () => expect([...lessonStates(lessons, new Set()).values()]).toEqual(["unlocked", "locked", "locked"]));
  it("needs the quiz as well as the criteria", () => {
    expect(meetsBar(["x"], new Set(["x"]), { required: true, passed: false })).toBe(false);
    expect(meetsBar(["x"], new Set(["x"]), { required: false, passed: false })).toBe(true);
  });
  it("leaves a finished lesson finished when the course changes", () => {
    expect(lessonStates(lessons, new Set(["a"])).get("a")).toBe("completed");
  });
});
