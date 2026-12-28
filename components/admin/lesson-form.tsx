import { saveLessonAction } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import type { LessonDraft } from "@/lib/content/drafts";
import type { Row } from "@/lib/db/types";
import { Area, Field, Hidden, inputClass } from "./ui";

/** One empty extra row per list is how you add; clearing a title or text removes. */
export function LessonForm({ lesson, tools, guides, back, item, seen }: { lesson: LessonDraft; tools: Row<"products">[]; guides: Row<"guides">[]; back: string; item: string; seen: string }) {
  const steps = [...lesson.steps, null];
  const criteria = [...lesson.acceptance_criteria, null];
  const quiz = [...(lesson.quiz ?? []), null];
  return (
    <form action={saveLessonAction} className="space-y-4">
      <Hidden back={back} item={item} seen={seen} steps={steps.length} criteria={criteria.length} questions={quiz.length} />
      <Field label="Title" name="title" defaultValue={lesson.title} required />
      <Field label="Subtitle" name="subtitle" defaultValue={lesson.subtitle} />
      <Area label="Goal" name="goal" defaultValue={lesson.goal} />
      {steps.map((step, i) => (
        <details key={step?.id ?? "new"} open={!step ? false : i === 0} className="rounded-lg border p-3">
          <summary className="cursor-pointer text-sm font-medium">{step ? `Step ${i + 1}: ${step.title}` : "Add a step"}</summary>
          <div className="mt-3 space-y-2">
            <div className="grid gap-2 sm:grid-cols-[1fr_6rem]">
              <Field label="Title" name={`step.${i}.title`} defaultValue={step?.title} />
              <Field label="Order" name={`step.${i}.order`} type="number" defaultValue={i + 1} />
            </div>
            <Area label="What to do" name={`step.${i}.content`} defaultValue={step?.content} />
            <Area label="Commands (one per line)" name={`step.${i}.commands`} defaultValue={step?.commands.join("\n")} />
            {[{ slug: "default", name: "Any tool" }, ...tools].map((tool) => (
              <Area key={tool.slug} label={`Directions: ${tool.name}`} name={`step.${i}.dir.${tool.slug}`} rows={2} defaultValue={step?.tool_directions?.[tool.slug]} />
            ))}
            <Field label="Terminal way: skill" name={`step.${i}.skill`} defaultValue={step?.terminal_way?.skill} />
            <Area label="Terminal way: directions" name={`step.${i}.terminal`} rows={2} defaultValue={step?.terminal_way?.text} />
            <fieldset className="text-sm">
              <legend className="font-medium">Guides this step relies on</legend>
              {guides.map((g) => (
                <label key={g.id} className="mr-4 inline-flex items-center gap-1">
                  <input type="checkbox" name={`step.${i}.guides`} value={g.id} defaultChecked={step?.guide_ids?.includes(g.id)} />{g.name}
                </label>
              ))}
            </fieldset>
          </div>
        </details>
      ))}
      <fieldset className="space-y-3">
        <legend className="font-semibold">Acceptance criteria</legend>
        {criteria.map((c, i) => (
          <div key={c?.id ?? "new"} className="grid gap-2 sm:grid-cols-[1fr_1fr_5rem]">
            <Field label={c ? "Criterion" : "Add a criterion"} name={`criterion.${i}.text`} defaultValue={c?.text} />
            <Field label="Report-back question (optional)" name={`criterion.${i}.prompt`} defaultValue={c?.report_prompt ?? ""} />
            <Field label="Order" name={`criterion.${i}.order`} type="number" defaultValue={i + 1} />
          </div>
        ))}
      </fieldset>
      <fieldset className="space-y-3">
        <legend className="font-semibold">Quiz</legend>
        {quiz.map((q, i) => (
          <div key={i} className="space-y-2 rounded-lg border p-3">
            <Field label={q ? `Question ${i + 1}` : "Add a question"} name={`question.${i}.text`} defaultValue={q?.text} />
            <Area label="Choices (one per line)" name={`question.${i}.choices`} defaultValue={q?.choices.join("\n")} />
            <label className="block text-sm font-medium">Right answer (line number)<input type="number" min={1} name={`question.${i}.correct`} defaultValue={(q?.correct ?? 0) + 1} className={`mt-1 ${inputClass}`} /></label>
            <Area label="Why" name={`question.${i}.explanation`} rows={2} defaultValue={q?.explanation} />
          </div>
        ))}
      </fieldset>
      <Area label="When they finish" name="completion_note" defaultValue={lesson.completion_note} />
      <Button>Save</Button>
    </form>
  );
}
