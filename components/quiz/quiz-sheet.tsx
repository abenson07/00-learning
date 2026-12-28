"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import { answerQuizAction, openQuizAction } from "@/app/courses/[slug]/lessons/actions";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import type { QuestionView, QuizView } from "@/lib/quiz/attempts";

export function QuizSheet({ slug, lessonId, passed, passagePath }: { slug: string; lessonId: string; passed: boolean; passagePath: string }) {
  const [open, setOpen] = useState(false);
  const [quiz, setQuiz] = useState<QuizView | null>(null);
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();

  const run = (work: () => Promise<QuizView>) =>
    start(async () => {
      try {
        setQuiz(await work());
        setError(false);
      } catch {
        setError(true);
      }
    });

  return (
    <>
      <Button
        variant={passed ? "outline" : "default"}
        onClick={() => {
          setOpen(true);
          run(() => openQuizAction(slug, lessonId));
        }}
      >
        {passed ? "Quiz passed. Review" : "Take the quiz"}
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="overflow-y-auto p-5">
          <SheetHeader>
            <SheetTitle>Lesson quiz</SheetTitle>
            <SheetDescription>Pick one answer for each question.</SheetDescription>
          </SheetHeader>
          {error && <p role="alert" className="mt-4 text-sm text-destructive">That didn&apos;t save. Try again.</p>}
          {!quiz && !error && <p className="mt-6 text-sm text-muted-foreground">Loading…</p>}
          {quiz && (
            <div className="mt-6 space-y-6">
              {quiz.finished && (
                <div role="status" className="rounded-lg border bg-muted/30 p-4">
                  <p className="font-semibold">{quiz.passed ? "Passed" : "Not passed yet"}: {quiz.score}%</p>
                  <Button variant="outline" size="sm" className="mt-3" disabled={pending} onClick={() => run(() => openQuizAction(slug, lessonId, true))}>
                    Retake
                  </Button>
                </div>
              )}
              {quiz.questions.map((question, i) => (
                <Question
                  key={question.id}
                  number={i + 1}
                  question={question}
                  disabled={pending || quiz.finished}
                  passagePath={passagePath}
                  onPassage={() => setOpen(false)}
                  onPick={(choiceId) => run(() => answerQuizAction(slug, lessonId, quiz.attemptId, question.id, choiceId))}
                />
              ))}
            </div>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}

function Question({ number, question, disabled, passagePath, onPick, onPassage }: {
  number: number;
  question: QuestionView;
  disabled: boolean;
  passagePath: string;
  onPick: (choiceId: string) => void;
  onPassage: () => void;
}) {
  const { result } = question;
  const locked = disabled || (result !== null && !result.retry);
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">{number}. {question.text}</legend>
      {question.choices.map((choice) => {
        const picked = question.answered === choice.id;
        const correct = result?.correctChoiceId === choice.id;
        return (
          <button
            key={choice.id}
            type="button"
            aria-pressed={picked}
            disabled={locked}
            onClick={() => onPick(choice.id)}
            className={`block min-h-11 w-full rounded-lg border px-3 py-2 text-left text-sm ${correct ? "border-emerald-600 bg-emerald-600/10" : picked ? "border-foreground bg-muted" : "border-border hover:bg-muted"}`}
          >
            {choice.text}
            {correct && <span className="ml-2 text-xs font-semibold">Correct</span>}
          </button>
        );
      })}
      {result && (
        <div role="status" className="space-y-1 text-sm">
          <p className="font-medium">{result.right ? "Right." : result.retry ? "Not quite. Try again." : "Not quite."}</p>
          {result.passage && (
            <Link href={`${passagePath}?read=${encodeURIComponent(result.passage.slug)}&block=${result.passage.blockId}`} onClick={onPassage} className="underline">
              Read the passage that answers this
            </Link>
          )}
          {result.explanation && <p className="text-muted-foreground">{result.explanation}</p>}
        </div>
      )}
    </fieldset>
  );
}
