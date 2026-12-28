import Link from "next/link";
import { notFound } from "next/navigation";

import { describeAction } from "@/app/ideas/actions";
import { cardClass, LearnerShell, PageHeader } from "@/components/layout/learner-shell";
import { Button } from "@/components/ui/button";
import { IDEA_STATE_LABEL } from "@/lib/ideas/labels";
import { requireViewer } from "@/lib/server/context";

export default async function IdeasPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const { store, viewer, flags } = await requireViewer("/ideas");
  if (flags.ideaToPlan !== true) notFound();
  const [levels, projects] = await Promise.all([
    store.find("levels", { orderBy: "position" }),
    store.find("idea_projects", { where: { user_id: viewer.id }, orderBy: "created_at", desc: true }),
  ]);
  return (
    <LearnerShell>
      <PageHeader title="Plan my idea" description="Describe the app. We'll size it, then turn it into a course." />
      {error && <p role="alert" className="mb-4 text-sm text-destructive">{error}</p>}
      <form action={describeAction} className={`${cardClass} max-w-2xl space-y-3`}>
        <label className="block text-sm font-medium">Your level
          <select name="level" className="mt-1 block min-h-10 w-full rounded-md border border-input bg-background px-2">
            {levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </label>
        <label className="block text-sm font-medium">Your idea
          <textarea name="description" required rows={5} className="mt-1 w-full rounded-md border border-input bg-background p-2" />
        </label>
        <Button>Size my idea</Button>
      </form>
      {projects.length > 0 && (
        <ul className="mt-8 max-w-2xl space-y-3">
          {projects.map((p) => (
            <li key={p.id}>
              <Link href={`/ideas/${p.id}`} className={`${cardClass} flex justify-between gap-3 hover:shadow-md`}>
                <span className="min-w-0 truncate">{p.description}</span>
                <span className="shrink-0 text-sm text-muted-foreground">{IDEA_STATE_LABEL[p.state]}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </LearnerShell>
  );
}
