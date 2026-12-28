import { criterionAction } from "@/app/courses/[slug]/lessons/actions";
import { Button } from "@/components/ui/button";
import type { Criterion } from "@/lib/curriculum/lesson-plan-data";

type Props = { slug: string; lessonId: string; items: Criterion[]; ticked: Set<string>; reports: Record<string, string>; locked: boolean };

export function AcceptanceCriteriaList({ slug, lessonId, items, ticked, reports, locked }: Props) {
  return (
    <ul className="space-y-3">
      {items.map((item) => {
        const on = ticked.has(item.id);
        return (
          <li key={item.id}>
            <form action={criterionAction} className="space-y-2">
              <input type="hidden" name="slug" value={slug} />
              <input type="hidden" name="lessonId" value={lessonId} />
              <input type="hidden" name="criterionId" value={item.id} />
              <input type="hidden" name="on" value={on ? "0" : "1"} />
              <button role="checkbox" aria-checked={on} disabled={locked} className="flex min-h-9 w-full items-start gap-3 text-left text-[15px] leading-relaxed">
                <span aria-hidden className={`mt-1 flex size-5 shrink-0 items-center justify-center rounded border ${on ? "border-foreground bg-foreground text-background" : "border-input bg-card"}`}>
                  {on ? "✓" : ""}
                </span>
                <span>{item.text}</span>
              </button>
              {item.kind === "report_back" && (
                <label className="ml-8 block text-sm">
                  <span className="text-muted-foreground">{item.report_prompt ?? "Your report"}</span>
                  <textarea name="report" defaultValue={reports[item.id]} readOnly={locked} required={!on} rows={3} className="mt-1 w-full rounded-md border border-input bg-card p-2 text-sm" />
                  {!locked && !on && <Button size="sm" variant="outline">Save and tick</Button>}
                </label>
              )}
            </form>
          </li>
        );
      })}
    </ul>
  );
}
