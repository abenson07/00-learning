import { describe, expect, it } from "vitest";

import { scoreQuiz } from "./score";

const q = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `q${i}`, correct_choice_id: "a" }));
const answers = (n: number, wrong: number) => Object.fromEntries(q(n).map((x, i) => [x.id, i < wrong ? "b" : "a"]));
const run = (n: number, wrong: number, passPercent = 80, retry = false, latest = answers(n, wrong)) =>
  scoreQuiz({ questions: q(n), firstAnswers: answers(n, wrong), latestAnswers: latest, passPercent, retryUntilPass: retry });

describe("quiz score", () => {
  it("passes at 80 and fails at 75", () => {
    expect(run(5, 1).passed).toBe(true);
    expect(run(4, 1).passed).toBe(false);
    expect(run(4, 1, 75).passed).toBe(true);
  });
  it("passes on retry with a low first score", () => {
    const result = run(4, 4, 80, true, answers(4, 0));
    expect([result.passed, result.firstScore]).toEqual([true, 0]);
  });
  it("never passes an empty quiz", () => expect(run(0, 0, 0).passed).toBe(false));
});
