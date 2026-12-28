import { describe, expect, it } from "vitest";

import { FLAGS, getFlagDefinition, parseFlagKey } from "./registry";

const keys = new Set(FLAGS.map((f) => f.key));

describe("flag registry", () => {
  it("only depends on flags that exist", () => {
    for (const f of FLAGS) for (const d of f.dependsOn) expect(keys.has(d)).toBe(true);
  });
  it("has no dependency cycles", () => {
    const visit = (key: string, seen: string[]) => {
      expect(seen).not.toContain(key);
      for (const d of getFlagDefinition(key).dependsOn) visit(d, [...seen, key]);
    };
    for (const f of FLAGS) visit(f.key, []);
  });
  it("parses pattern keys", () => {
    expect(parseFlagKey("course:movie-app")).toEqual({ prefix: "course", id: "movie-app" });
    expect(getFlagDefinition("ab:12").kind).toBe("variant");
    expect(parseFlagKey("course:")).toBeNull();
  });
});
