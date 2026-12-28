export type WrongStep = "passage" | "answer" | "retry";

/** What happens after a wrong answer, in this order. */
export function wrongAnswerSteps(flags: Record<string, unknown>, hasPassage = true): WrongStep[] {
  return [
    flags.quizPointToPassage === true && hasPassage ? "passage" : null,
    flags.quizShowAnswer === true ? "answer" : null,
    flags.quizRetryUntilPass === true ? "retry" : null,
  ].filter((s): s is WrongStep => s !== null);
}
