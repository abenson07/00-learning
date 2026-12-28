import file from "@/lessons-01-07.json";
import type { Criterion, CurriculumLesson, LessonPlanContent, LessonStep } from "@/lib/curriculum/lesson-plan-data";
import { STAND_IN, uid } from "../ids";
import { directionsFor, terminalWayFor } from "./directions";

export const LESSON_PROFICIENCIES: Record<string, string[]> = {
  "lesson-01": ["up-and-running", "pages-that-connect", "done-means-done"],
  "lesson-02": ["works-on-every-screen"],
  "lesson-03": ["data-drives-the-page"],
  "lesson-04": ["state-of-mind"],
  "lesson-05": ["agent-rules", "say-it-precisely", "the-loop"],
  "lesson-06": ["real-database", "keys-kept-safe"],
  "lesson-07": ["full-control-of-data"],
};

type RawLesson = Omit<CurriculumLesson, "acceptance_criteria"> & { acceptance_criteria: string[] };
const raw = (file as unknown as { lesson_plan: Omit<LessonPlanContent, "lessons"> & { lessons: RawLesson[] } }).lesson_plan;

function criteria(lessonId: string, texts: string[]): Criterion[] {
  return texts.map((text, i) => {
    const report = lessonId === "lesson-06" && i === 0;
    return {
      id: `${lessonId}-c${i + 1}`,
      text,
      kind: report ? "report_back" : "check",
      report_prompt: report ? `${STAND_IN}: paste your movies table schema.` : null,
    };
  });
}

/** Alex's words are kept exactly; only ids and the new container fields are added. */
export const movieApp: LessonPlanContent = {
  ...raw,
  lessons: raw.lessons.map((lesson) => ({
    ...lesson,
    summary: `${STAND_IN}: a one line summary of "${lesson.title}".`,
    proficiencies: LESSON_PROFICIENCIES[lesson.id] ?? [],
    video_slot: lesson.id === "lesson-01" ? "lesson-01-intro" : null,
    acceptance_criteria: criteria(lesson.id, lesson.acceptance_criteria),
    steps: lesson.steps.map((step): LessonStep => {
      const id = `${lesson.id}-s${step.number}`;
      return {
        ...step,
        id,
        tool_directions: directionsFor(id, step.content),
        terminal_way: terminalWayFor(id),
        guide_ids: lesson.id === "lesson-06" && step.type === "external_setup" ? [uid("guide-supabase")] : [],
      };
    }),
  })),
};

/** A second, clearly invented course, so bundles and carry-over can be seen. */
export const followUp: LessonPlanContent = {
  id: "follow-up",
  title: `${STAND_IN}: Follow-up app`,
  description: `${STAND_IN}: a short second course used to demonstrate several courses at once.`,
  lessons: [1, 2].map((n) => ({
    id: `follow-${n}`,
    number: n,
    phase: `${STAND_IN} phase`,
    title: `${STAND_IN}: follow-up lesson ${n}`,
    subtitle: `${STAND_IN} subtitle.`,
    estimated_time: "~30 minutes",
    goal: `${STAND_IN} goal.`,
    summary: `${STAND_IN}: summary of follow-up lesson ${n}.`,
    proficiencies: n === 2 ? ["full-control-of-data"] : [],
    foundational_reading: [
      { article_id: "COMP-101", title: "What a component is", reason: `${STAND_IN}: a reminder before you start.` },
    ],
    steps: [
      {
        id: `follow-${n}-s1`,
        number: 1,
        title: `${STAND_IN} step`,
        type: "cursor_prompt",
        type_label: "Prompt",
        content: `${STAND_IN}: ask your coding agent to make one small change.`,
        commands: [],
        prompt_guidance: null,
        example_prompt: `${STAND_IN}: add a footer to every page.`,
        browser_check: null,
        inline_articles: [],
        concept: null,
        tool_directions: { default: `${STAND_IN}: paste the prompt into your coding tool.` },
      },
    ],
    acceptance_criteria: [{ id: `follow-${n}-c1`, text: `${STAND_IN}: the change shows in the browser.`, kind: "check" as const, report_prompt: null }],
    completion_note: `${STAND_IN} closing note.`,
  })),
};

export const skillLesson: CurriculumLesson = {
  id: "skill-git-1",
  number: 0,
  phase: "Learn by hand",
  title: `${STAND_IN}: commit and push with Git`,
  subtitle: `${STAND_IN}: the Git commands behind what your agent does.`,
  estimated_time: "~20 minutes",
  goal: `${STAND_IN}: make one commit and push it yourself.`,
  summary: `${STAND_IN}: learn the Git commands by hand.`,
  proficiencies: ["first-pull-request"],
  foundational_reading: [],
  steps: [
    {
      id: "skill-git-1-s1",
      number: 1,
      title: `${STAND_IN}: commit your work`,
      type: "terminal",
      type_label: "Terminal",
      content: `${STAND_IN}: save a snapshot of your project.`,
      commands: ["git add .", 'git commit -m "My first commit"', "git push"],
      prompt_guidance: null,
      example_prompt: null,
      browser_check: null,
      inline_articles: [],
      concept: null,
      tool_directions: { default: `${STAND_IN}: run these in your project folder.` },
    },
  ],
  acceptance_criteria: [{ id: "skill-git-1-c1", text: `${STAND_IN}: your commit shows on GitHub.`, kind: "check", report_prompt: null }],
  completion_note: `${STAND_IN} closing note.`,
};
