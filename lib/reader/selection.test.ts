import { describe, expect, it } from "vitest";

import { findNear, placeBar, quoteFor, rangesFor } from "./selection";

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

describe("the bar for selected text", () => {
  const line = (top: number, left = 100, right = 300) => ({ top, bottom: top + 20, left, right });
  const place = (first: ReturnType<typeof line>, last = first) => placeBar({ first, last, bar: { width: 100, height: 40 }, area: { left: 50, right: 400 }, limit: 600, gap: 8 });
  it("sits centered under the text", () => expect(place(line(100))).toEqual({ left: 150, top: 128 }));
  it("goes over the text when the player is in the way", () => expect(place(line(560))).toEqual({ left: 150, top: 512 }));
  it("stays inside the article", () => {
    expect(place(line(100, 50, 60)).left).toBe(50);
    expect(place(line(100, 390, 400)).left).toBe(300);
  });
  it("stays in view when the selection fills the screen", () => expect(place(line(-50), line(700)).top).toBe(560));
});
