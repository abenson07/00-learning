/** Turns the editor's form fields back into a draft, keeping anything the form doesn't show. */
import type { LessonDraft } from "@/lib/content/drafts";
import type { Criterion, LessonStep } from "@/lib/curriculum/lesson-plan-data";

const get = (form: FormData, key: string) => String(form.get(key) ?? "").replace(/\r\n/g, "\n").trim();
const lines = (form: FormData, key: string) => get(form, key).split("\n").map((l) => l.trim()).filter(Boolean);
const count = (form: FormData, key: string) => Math.min(100, Number(get(form, key)) || 0);
/** Rows in the order typed into their "order" boxes; a row with no title is removed. */
const ordered = <T>(rows: { order: number; index: number; row: T }[]) => rows.sort((a, b) => a.order - b.order || a.index - b.index).map((r) => r.row);

export function lessonFromForm(form: FormData, previous: LessonDraft, toolSlugs: string[]): LessonDraft {
  const steps = ordered(
    Array.from({ length: count(form, "steps") }, (_, i) => i).flatMap((i) => {
      const title = get(form, `step.${i}.title`);
      if (!title) return [];
      const old = previous.steps[i];
      const directions = Object.fromEntries(["default", ...toolSlugs].map((slug) => [slug, get(form, `step.${i}.dir.${slug}`)]).filter(([, v]) => v));
      const skill = get(form, `step.${i}.skill`);
      const terminal = get(form, `step.${i}.terminal`);
      const row: LessonStep = {
        ...(old ?? { type: "build", type_label: "Build", prompt_guidance: null, example_prompt: null, browser_check: null, inline_articles: [], concept: null }),
        number: 0,
        id: old?.id ?? `step-${crypto.randomUUID().slice(0, 8)}`,
        title,
        content: get(form, `step.${i}.content`),
        commands: lines(form, `step.${i}.commands`),
        tool_directions: directions,
        terminal_way: skill && terminal ? { skill, text: terminal } : null,
        guide_ids: form.getAll(`step.${i}.guides`).map(String),
      };
      return [{ order: Number(get(form, `step.${i}.order`)) || i + 1, index: i, row }];
    }),
  ).map((s, i) => ({ ...s, number: i + 1 }));

  const acceptance_criteria = ordered(
    Array.from({ length: count(form, "criteria") }, (_, i) => i).flatMap((i) => {
      const text = get(form, `criterion.${i}.text`);
      if (!text) return [];
      const report = get(form, `criterion.${i}.prompt`);
      const row: Criterion = { id: previous.acceptance_criteria[i]?.id ?? `c-${crypto.randomUUID().slice(0, 8)}`, text, kind: report ? "report_back" : "check", report_prompt: report || null };
      return [{ order: Number(get(form, `criterion.${i}.order`)) || i + 1, index: i, row }];
    }),
  );

  const quiz = Array.from({ length: count(form, "questions") }, (_, i) => i).flatMap((i) => {
    const text = get(form, `question.${i}.text`);
    const choices = lines(form, `question.${i}.choices`);
    if (!text) return [];
    if (choices.length < 2) throw new Error(`Question ${i + 1} needs at least two choices.`);
    const correct = Number(get(form, `question.${i}.correct`) || 1) - 1;
    if (!Number.isInteger(correct) || correct < 0 || correct >= choices.length) throw new Error(`Question ${i + 1}: the right answer must be one of its choices.`);
    return [{ text, choices, correct, explanation: get(form, `question.${i}.explanation`) }];
  });

  return { ...previous, title: get(form, "title"), subtitle: get(form, "subtitle"), goal: get(form, "goal"), completion_note: get(form, "completion_note"), steps, acceptance_criteria, quiz };
}
