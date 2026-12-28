import { describe, expect, it } from "vitest";

import { personaId } from "@/supabase/seed/learners";
import { testContext } from "@/tests/context";
import { answerQuestion, openAttempt } from "./attempts";

describe("quiz attempts", () => {
  it("hides the answer, locks the first one and refuses other people", async () => {
    const context = await testContext(personaId("midway"));
    const open = await openAttempt(context, "movie-tracker", "lesson-03");
    expect(JSON.stringify(open)).not.toContain("correct");
    const q = open.questions[0];
    const wrong = await answerQuestion(context, "movie-tracker", "lesson-03", open.attemptId, q.id, "b");
    expect(wrong.questions[0].result).toMatchObject({ right: false, correctChoiceId: null });
    const changed = await answerQuestion(context, "movie-tracker", "lesson-03", open.attemptId, q.id, "a");
    expect(changed.questions[0].answered).toBe("b");
    const other = await testContext(personaId("byhand"));
    await expect(answerQuestion(other, "movie-tracker", "lesson-03", open.attemptId, q.id, "a")).rejects.toThrow();
  });
});
