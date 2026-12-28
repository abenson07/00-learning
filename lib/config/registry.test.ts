import { describe, expect, it } from "vitest";

import { buildConfig, parseConfigValue, type ConfigKey } from "./registry";

describe("system variables", () => {
  it("has the PRD defaults", () => {
    const c = buildConfig([]);
    expect([c.defaultAccessDays, c.quizPassPercent, c.abMinReadersPerVersion, c.readerCapUsdPerWeek]).toEqual([42, 80, 30, 0.5]);
  });
  it("rejects negative numbers and percents over 100", () => {
    expect(() => parseConfigValue("defaultAccessDays", -1)).toThrow();
    expect(() => parseConfigValue("quizPassPercent", 101)).toThrow();
  });
  it("throws for unknown keys", () => expect(() => parseConfigValue("nope" as ConfigKey, 1)).toThrow(/Unknown/));
  it("falls back when a stored value is bad", () => {
    expect(buildConfig([{ key: "quizPassPercent", value: "x" }]).quizPassPercent).toBe(80);
  });
});
