import { describe, expect, it } from "vitest";

import { reanchor } from "./reanchor";

const anchor = { blockId: "a", startOffset: 4, endBlockId: "a", endOffset: 7, quote: "two" };

describe("re-anchoring", () => {
  it("finds a moved passage and gives up on a deleted one", () => {
    expect(reanchor(anchor, [{ id: "z", text: "now two is here" }])).toMatchObject({ blockId: "z", startOffset: 4, endOffset: 7 });
    expect(reanchor(anchor, [{ id: "a", text: "gone" }])).toBeNull();
  });
});
