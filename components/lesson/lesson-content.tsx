import { FileText } from "lucide-react";
import Link from "next/link";

import { completeLessonAction, tickStepAction } from "@/app/courses/[slug]/lessons/actions";
import { VideoSlot } from "@/components/courses/video-slot";
import { AcceptanceCriteriaList } from "@/components/lesson/acceptance-criteria-list";
import { DirectionTabs } from "@/components/lesson/direction-tabs";
import { CopyableCommandBlock, ExamplePromptCopyLink } from "@/components/lesson/plan-step-client";
import { ReadFirst, type ReadingCard } from "@/components/lesson/read-first";
import { QuizSheet } from "@/components/quiz/quiz-sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { CurriculumLesson } from "@/lib/curriculum/lesson-plan-data";
import type { Direction } from "@/lib/lessons/directions";
import { meetsBar } from "@/lib/lessons/unlock";

export type LessonViewProps = {
  slug: string;
  trackId: string;
  courseTitle: string;
  lesson: CurriculumLesson;
  reading: ReadingCard[];
  directions: Record<string, { options: Direction[]; selected: string }>;
  stepsDone: Set<string>;
  ticked: Set<string>;
  reports: Record<string, string>;
  quiz: { required: boolean; passed: boolean };
  finished: boolean;
  justFinished: boolean;
  nextLessonId: string | null;
  video: { title: string; url: string | null } | null;
  error?: string;
};

export function LessonContent(p: LessonViewProps) {
  const { lesson, slug } = p;
  const path = `/courses/${slug}/lessons/${lesson.id}`;
  const ready = meetsBar(lesson.acceptance_criteria.map((c) => c.id), p.ticked, p.quiz);
  const panel = "rounded-xl border border-border/70 bg-muted/20 px-5 py-6 md:px-8 md:py-8";

  return (
    <article className="space-y-10">
      <header className="space-y-4 border-b border-border/80 pb-8">
        <nav className="flex flex-wrap items-center gap-x-2 text-[13px] text-muted-foreground" aria-label="Breadcrumb">
          <Link href={`/courses/${slug}`} className="hover:text-foreground">{p.courseTitle}</Link>
          <span aria-hidden>/</span>
          <span className="font-medium text-foreground">{lesson.optional ? "Optional lesson" : `Lesson ${lesson.number}`}</span>
        </nav>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{lesson.phase}</Badge>
          <span className="text-[13px] text-muted-foreground">{lesson.estimated_time}</span>
          {p.finished && <Badge>Finished</Badge>}
        </div>
        <div>
          <h1 className="text-balance text-3xl font-semibold tracking-tight">{lesson.title}</h1>
          <p className="mt-3 text-pretty text-muted-foreground">{lesson.subtitle}</p>
        </div>
        <div className="rounded-xl border border-border/80 bg-muted/30 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Goal</p>
          <p className="mt-2 text-sm leading-relaxed">{lesson.goal}</p>
        </div>
        {p.video && <VideoSlot title={p.video.title} url={p.video.url} />}
      </header>

      <ReadFirst items={p.reading} path={path} />

      <section aria-labelledby="steps" className="space-y-6">
        <h2 id="steps" className="text-lg font-semibold">Steps</h2>
        <ol className="flex flex-col gap-8">
          {lesson.steps.map((step) => {
            const done = p.stepsDone.has(step.id!);
            const way = p.directions[step.id!];
            return (
              <li key={step.id} id={`step-${step.number}`} className="scroll-mt-10">
                <div className={`${panel} space-y-6`}>
                  <header className="space-y-1">
                    <p className="text-[13px] text-muted-foreground">Step {step.number}</p>
                    <h3 className="text-balance text-xl font-bold tracking-tight">{step.title}</h3>
                    <p className="text-sm text-muted-foreground">{step.type_label}</p>
                  </header>
                  <DirectionTabs id={step.id!} cookie={`dir_${p.trackId}`} options={way.options} selected={way.selected} />
                  {step.inline_articles.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {step.inline_articles.map((a) => (
                        <Link key={a.article_id} href={`${path}?read=${encodeURIComponent(a.article_id)}`} scroll={false} className="inline-flex max-w-full items-center gap-2 rounded-lg border border-border/80 bg-card px-3 py-2 text-[13px] hover:bg-muted">
                          <FileText className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                          {a.note.split(/\s+—\s+|\s+–\s+/)[0]}
                        </Link>
                      ))}
                    </div>
                  )}
                  {step.commands.length > 0 && <CopyableCommandBlock commandText={step.commands.join("\n")} exampleOutput={step.command_example_output ?? null} />}
                  {(step.prompt_guidance || step.example_prompt) && (
                    <div>
                      <p className="text-[13px] text-muted-foreground">{step.prompt_guidance ? "Prompt guidance" : "Example prompt"}</p>
                      {step.prompt_guidance && <p className="mt-2 text-[15px] leading-relaxed">{step.prompt_guidance}</p>}
                      {step.example_prompt && <ExamplePromptCopyLink promptText={step.example_prompt} />}
                    </div>
                  )}
                  {step.browser_check && (
                    <div>
                      <p className="text-[13px] text-muted-foreground">Browser check</p>
                      <p className="mt-2 text-[15px] leading-relaxed">{step.browser_check}</p>
                    </div>
                  )}
                  {step.concept && (
                    <div className="rounded-xl border border-border/80 bg-background/60 p-4">
                      <p className="text-[13px] text-muted-foreground">Concept</p>
                      <p className="mt-2 font-semibold">{step.concept.title}</p>
                      <p className="mt-2 text-sm leading-relaxed">{step.concept.body}</p>
                      {step.concept.user_story_example && (
                        <dl className="mt-4 space-y-2 rounded-lg border border-border/60 bg-muted/30 p-3 text-sm">
                          {([["As a", "as_a"], ["I want to", "i_want_to"], ["So that", "so_that"]] as const).map(([label, key]) => (
                            <div key={key}>
                              <dt className="text-[11px] font-medium uppercase text-muted-foreground">{label}</dt>
                              <dd>{step.concept!.user_story_example![key]}</dd>
                            </div>
                          ))}
                        </dl>
                      )}
                    </div>
                  )}
                  <form action={tickStepAction}>
                    <input type="hidden" name="slug" value={slug} />
                    <input type="hidden" name="lessonId" value={lesson.id} />
                    <input type="hidden" name="stepId" value={step.id} />
                    <input type="hidden" name="on" value={done ? "0" : "1"} />
                    <Button variant={done ? "secondary" : "outline"} size="sm" aria-pressed={done}>{done ? "✓ Done" : "Mark step done"}</Button>
                  </form>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section id="criteria" aria-labelledby="criteria-title" className={`${panel} space-y-4`}>
        <h2 id="criteria-title" className="text-lg font-semibold">Acceptance criteria</h2>
        <p className="text-[15px] font-medium">Here&apos;s how you test it:</p>
        {p.error && <p role="alert" className="text-sm text-destructive">{p.error}</p>}
        <AcceptanceCriteriaList slug={slug} lessonId={lesson.id} items={lesson.acceptance_criteria} ticked={p.ticked} reports={p.reports} locked={p.finished} />
        <p className="text-sm">If any of this doesn&apos;t work, prompt Cursor to fix it.</p>
      </section>

      <footer className="space-y-4 rounded-xl border border-border/80 border-l-4 border-l-sage bg-muted/30 px-5 py-5">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">What&apos;s next</p>
        <p className="text-sm leading-relaxed">{lesson.completion_note}</p>
        <div className="flex flex-wrap gap-3">
          {p.quiz.required && <QuizSheet slug={slug} lessonId={lesson.id} passed={p.quiz.passed} passagePath={path} />}
          {!p.finished && (
            <form action={completeLessonAction}>
              <input type="hidden" name="slug" value={slug} />
              <input type="hidden" name="lessonId" value={lesson.id} />
              <Button disabled={!ready}>Finish lesson</Button>
            </form>
          )}
          {p.finished && p.nextLessonId && <Button asChild><Link href={`/courses/${slug}/lessons/${p.nextLessonId}`}>Next lesson</Link></Button>}
        </div>
        {!p.finished && !ready && <p className="text-xs text-muted-foreground">Tick every item{p.quiz.required ? " and pass the quiz" : ""} to finish.</p>}
        {p.justFinished && <p role="status" className="text-sm font-medium">Lesson finished. The next one is open.</p>}
      </footer>
    </article>
  );
}
