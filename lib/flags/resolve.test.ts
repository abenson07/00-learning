import { describe, expect, it } from "vitest";

import { explainFlag, resolveFlag, type FlagContext } from "./resolve";

const now = new Date("2027-01-10T00:00:00Z");
const ctx = (over: Partial<FlagContext> = {}): FlagContext => ({ personal: [], defaults: {}, now, ...over });
const own = (key: string, value: boolean, expiresAt: string | null) => ({ key, value, expiresAt, source: "manual" as const });

describe("flag resolution", () => {
  it("personal beats global beats registry", () => {
    expect(resolveFlag("library", ctx())).toBe(true);
    expect(resolveFlag("library", ctx({ defaults: { library: false } }))).toBe(false);
    expect(resolveFlag("library", ctx({ defaults: { library: false }, personal: [own("library", true, null)] }))).toBe(true);
  });
  it("treats a value expiring exactly now as expired", () => {
    expect(resolveFlag("library", ctx({ personal: [own("library", false, now.toISOString())] }))).toBe(true);
  });
  it("never expires a null expiry", () => {
    expect(resolveFlag("library", ctx({ personal: [own("library", false, null)], now: new Date("2999-01-01") }))).toBe(false);
  });
  it("forces a flag off when a dependency is off", () => {
    const r = explainFlag("readAhead", ctx({ defaults: { library: false }, personal: [own("readAhead", true, null)] }));
    expect(r).toMatchObject({ value: false, origin: "dependencyOff", blockedBy: "library" });
  });
  it("throws for unknown keys", () => expect(() => resolveFlag("nope", ctx())).toThrow(/Unknown flag/));
});
