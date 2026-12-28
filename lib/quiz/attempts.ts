/** Server side of the quiz. Correct answers leave only after a learner has answered. */
import { findOne, insertOne, updateOne } from "@/lib/db/store";
import type { QuizChoice, Row } from "@/lib/db/types";
import type { Signed } from "@/lib/server/context";
import { loadLesson } from "@/lib/lessons/load-lesson";
import { wrongAnswerSteps } from "./behaviors";
import { scoreQuiz } from "./score";

export type QuestionView = {
  id: string;
  text: string;
  choices: QuizChoice[];
  answered: string | null;
  result: null | { right: boolean; correctChoiceId: string | null; explanation: string | null; passage: { slug: string; blockId: string } | null; retry: boolean };
};

export type QuizView = { attemptId: string; questions: QuestionView[]; finished: boolean; passed: boolean; score: number | null };

async function quizFor(context: Signed, slug: string, lessonId: string) {
  const loaded = await loadLesson(context, slug, lessonId);
  if (loaded.kind !== "open" || !loaded.quiz.id) throw new Error("There's no quiz here.");
  const questions = await context.store.find("quiz_questions", { where: { quiz_id: loaded.quiz.id }, orderBy: "position" });
  return { quizId: loaded.quiz.id, questions };
}

async function view(context: Signed, attempt: Row<"quiz_attempts">, questions: Row<"quiz_questions">[]): Promise<QuizView> {
  const articles = await context.store.find("article", { where: { id: questions.map((q) => q.passage_article_id).filter((n): n is number => n !== null) } });
  return {
    attemptId: attempt.id,
    finished: attempt.finished_at !== null,
    passed: attempt.passed,
    score: attempt.finished_at ? attempt.first_answer_score : null,
    questions: questions.map((q) => {
      const answered = attempt.answers[q.id] ?? null;
      const right = answered === q.correct_choice_id;
      const slug = articles.find((a) => a.id === q.passage_article_id)?.slug;
      const steps = wrongAnswerSteps(context.flags, Boolean(slug && q.passage_block_id));
      const reveal = right || steps.includes("answer");
      return {
        id: q.id, text: q.text, choices: q.choices, answered,
        result: answered === null ? null : {
          right,
          correctChoiceId: reveal ? q.correct_choice_id : null,
          explanation: reveal && steps.includes("answer") ? q.explanation : null,
          passage: !right && steps.includes("passage") ? { slug: slug!, blockId: q.passage_block_id! } : null,
          retry: !right && steps.includes("retry"),
        },
      };
    }),
  };
}

/** The unfinished attempt if there is one, otherwise the last finished one, otherwise a new one. */
export async function openAttempt(context: Signed, slug: string, lessonId: string, retake = false): Promise<QuizView> {
  const { quizId, questions } = await quizFor(context, slug, lessonId);
  const { store, viewer, clock } = context;
  const all = await store.find("quiz_attempts", { where: { user_id: viewer.id, quiz_id: quizId }, orderBy: "attempt_number", desc: true });
  let attempt = all.find((a) => !a.finished_at) ?? (retake ? undefined : all[0]);
  attempt ??= await insertOne(store, "quiz_attempts", { user_id: viewer.id, quiz_id: quizId, attempt_number: (all[0]?.attempt_number ?? 0) + 1, started_at: clock.now().toISOString() });
  return view(context, attempt, questions);
}

export async function answerQuestion(context: Signed, slug: string, lessonId: string, attemptId: string, questionId: string, choiceId: string): Promise<QuizView> {
  const { quizId, questions } = await quizFor(context, slug, lessonId);
  const { store, viewer, clock, config, flags } = context;
  const attempt = await findOne(store, "quiz_attempts", { id: attemptId, user_id: viewer.id, quiz_id: quizId });
  if (!attempt) throw new Error("That attempt isn't yours.");
  const question = questions.find((q) => q.id === questionId);
  if (!question?.choices.some((c) => c.id === choiceId)) throw new Error("No such answer.");
  const retry = flags.quizRetryUntilPass === true;
  const previous = attempt.answers[questionId];
  // One answer per question, unless retry is on and the last one was wrong.
  if (attempt.finished_at || (previous && !(retry && previous !== question.correct_choice_id))) return view(context, attempt, questions);
  const answers = { ...attempt.answers, [questionId]: choiceId };
  const firstAnswers = { [questionId]: choiceId, ...attempt.first_answers };
  const result = scoreQuiz({ questions, firstAnswers, latestAnswers: answers, passPercent: config.quizPassPercent, retryUntilPass: retry });
  const finished = result.answered && (!retry || result.passed);
  const updated = await updateOne(store, "quiz_attempts", { id: attempt.id }, {
    answers, first_answers: firstAnswers,
    ...(finished ? { first_answer_score: result.firstScore, passed: result.passed, missed_question_ids: result.missed, finished_at: clock.now().toISOString() } : {}),
  });
  return view(context, updated, questions);
}
