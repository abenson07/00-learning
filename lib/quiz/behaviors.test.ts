import { describe, expect, it } from "vitest";

import { wrongAnswerSteps } from "./behaviors";

describe("wrong answer behaviors", () => {
  it("orders all eight combinations", () => {
    for (let n = 0; n < 8; n++) {
      const flags = { quizPointToPassage: Boolean(n & 1), quizShowAnswer: Boolean(n & 2), quizRetryUntilPass: Boolean(n & 4) };
      expect(wrongAnswerSteps(flags)).toEqual((["passage", "answer", "retry"] as const).filter((_, i) => n & (1 << i)));
    }
  });
  it("hides a missing passage", () => expect(wrongAnswerSteps({ quizPointToPassage: true }, false)).toEqual([]));
});
