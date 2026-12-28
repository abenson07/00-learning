import { describe, expect, it } from "vitest";

import { findNear, quoteFor, rangesFor } from "./selection";

const blocks = [{ id: "a", text: "one two one" }, { id: "b", text: "three four" }];

describe("selection anchoring", () => {
  it("quotes what the offsets cover, across blocks too", () => {
    expect(quoteFor(blocks, "a", 4, "a", 7)).toBe("two");
    expect(quoteFor(blocks, "a", 8, "b", 5)).toBe("one\nthree");
  });
  it("picks the right one of a repeated phrase", () => {
    expect(findNear(blocks[0].text, "one", 7)).toBe(8);
    expect(findNear(blocks[0].text, "one", 0)).toBe(0);
    expect(findNear(blocks[0].text, "nine", 0)).toBe(-1);
  });
  it("gives overlapping anchors their own ranges", () => {
    const at = (s: number, e: number) => rangesFor(blocks, { blockId: "a", startOffset: s, endBlockId: "a", endOffset: e, quote: "" });
    expect([...at(0, 7), ...at(4, 11)]).toEqual([{ blockId: "a", start: 0, end: 7 }, { blockId: "a", start: 4, end: 11 }]);
  });
});
