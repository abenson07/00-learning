export type Answers = Record<string, string>;
export type ScoreInput = {
  questions: { id: string; correct_choice_id: string }[];
  firstAnswers: Answers;
  latestAnswers: Answers;
  passPercent: number;
  retryUntilPass: boolean;
};

/** The score counts first answers. With retry on, getting everything right also passes. */
export function scoreQuiz({ questions, firstAnswers, latestAnswers, passPercent, retryUntilPass }: ScoreInput) {
  const missed = questions.filter((q) => firstAnswers[q.id] !== q.correct_choice_id).map((q) => q.id);
  const firstScore = questions.length ? Math.round(((questions.length - missed.length) / questions.length) * 100) : 0;
  const answered = questions.length > 0 && questions.every((q) => latestAnswers[q.id]);
  const allRight = questions.every((q) => latestAnswers[q.id] === q.correct_choice_id);
  const passed = answered && (retryUntilPass ? allRight : firstScore >= passPercent);
  return { firstScore, missed, answered, passed };
}
