import { describe, expect, it } from "vitest";

import { silentWav } from "./audio";
import { resumeAt } from "./listen-position";

describe("listening", () => {
  it("resumes where you were, or starts over", () => {
    const clips = [{ blockId: "a" }, { blockId: "b" }];
    expect(resumeAt(clips, { block_id: "b", seconds: 3 })).toEqual({ index: 1, seconds: 3 });
    expect(resumeAt(clips, { block_id: "gone", seconds: 3 })).toEqual({ index: 0, seconds: 0 });
  });
  it("makes silent audio of the asked length", () => expect(silentWav(2).length).toBe(44 + 16000));
});
