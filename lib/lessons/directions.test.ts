import { describe, expect, it } from "vitest";

import { chooseDirections, type DirectionInput } from "./directions";

const input: DirectionInput = {
  step: { content: "c", tool_directions: { default: "d", cursor: "in cursor" }, terminal_way: { skill: "git", text: "git init" } },
  tools: [{ slug: "claude-code", name: "Claude Code" }, { slug: "cursor", name: "Cursor" }],
  byHandSkills: [],
  flags: { toolDirections: true, learnByHand: true },
};

describe("directions", () => {
  it("falls back to default", () => expect(chooseDirections(input).options[0].text).toBe("d"));
  it("prefers the remembered choice, then a chosen skill", () => {
    expect(chooseDirections({ ...input, byHandSkills: ["git"] }).selected).toBe("terminal");
    expect(chooseDirections({ ...input, byHandSkills: ["git"], remembered: "cursor" }).selected).toBe("cursor");
  });
  it("follows the flags", () => {
    expect(chooseDirections({ ...input, flags: { toolDirections: true, learnByHand: false } }).options).toHaveLength(2);
    expect(chooseDirections({ ...input, flags: { toolDirections: false, learnByHand: false } }).options.map((o) => o.key)).toEqual(["default"]);
  });
});
