import { describe, expect, it } from "vitest";

import { fakeSpeech } from "./index";

describe("fake speech", () => {
  it("gives 30 seconds for 75 words and no clip for an empty block", async () => {
    const clips = await fakeSpeech.speak("v", [{ id: "a", text: "word ".repeat(75) }, { id: "b", text: "  " }], "stand-in");
    expect(clips.map((c) => [c.blockId, c.seconds])).toEqual([["a", 30]]);
  });
});
