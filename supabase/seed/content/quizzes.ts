import type { LessonPlanContent } from "@/lib/curriculum/lesson-plan-data";
import type { Block, Row } from "@/lib/db/types";
import { STAND_IN, uid } from "../ids";

type Passage = { articleId: number; block: Block };

export function quizFor(plan: LessonPlanContent, versionId: string, passage: (slug: string) => Passage | null) {
  const quizzes: Row<"quizzes">[] = [];
  const questions: Row<"quiz_questions">[] = [];
  for (const lesson of plan.lessons) {
    const quizId = uid(`quiz-${versionId}-${lesson.id}`);
    quizzes.push({ id: quizId, lesson_plan_version_id: versionId, lesson_id: lesson.id });
    const readings = lesson.foundational_reading;
    for (let i = 0; i < 4; i++) {
      const found = readings.length ? passage(readings[i % readings.length].article_id) : null;
      const topic = readings.length ? readings[i % readings.length].title : lesson.title;
      questions.push({
        id: uid(`q-${quizId}-${i}`),
        quiz_id: quizId,
        position: i + 1,
        text: `${STAND_IN}: question ${i + 1} about ${topic}. Which answer is right?`,
        choices: [
          { id: "a", text: `${STAND_IN}: the right answer` },
          { id: "b", text: `${STAND_IN}: a common mistake` },
          { id: "c", text: `${STAND_IN}: another wrong answer` },
        ],
        correct_choice_id: "a",
        explanation: `${STAND_IN}: why the first answer is right.`,
        passage_article_id: found?.articleId ?? null,
        passage_block_id: found?.block.id ?? null,
      });
    }
  }
  return { quizzes, questions };
}
