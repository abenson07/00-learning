import { describe, expect, it } from "vitest";

import { nextState } from "./machine";

describe("idea states", () => {
  it("walks the paid path and refuses shortcuts", () => {
    let state = nextState("describing", "needsQuote");
    for (const e of ["quoted", "paid", "briefApproved", "generationFailed", "rerun", "generated", "sendBack", "returned", "publish"] as const) state = nextState(state, e);
    expect(state).toBe("ready");
    expect(() => nextState("describing", "paid")).toThrow();
    expect(() => nextState("awaiting_quote", "paid")).toThrow();
    expect(() => nextState("ready", "rerun")).toThrow();
  });
});
