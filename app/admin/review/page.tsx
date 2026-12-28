import Link from "next/link";

import { quoteAction, rerunAction } from "@/app/admin/actions";
import { Card, Field, Hidden, Page, Table } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { IDEA_STATE_LABEL } from "@/lib/ideas/labels";
import { requireAdminViewer } from "@/lib/server/context";

const SOURCES = { alex_text: "Written from your notes", new_course: "New course", idea: "Learner idea", edit: "Edit" };
const back = "/admin/review";

export default async function ReviewQueue({ searchParams }: { searchParams: Promise<{ source?: string; error?: string; saved?: string }> }) {
  const { source } = await searchParams;
  const { store } = await requireAdminViewer();
  const [batches, ideas, people] = await Promise.all([
    store.find("content_batches", { orderBy: "created_at", desc: true }),
    store.find("idea_projects", { orderBy: "created_at", desc: true }),
    store.find("profiles"),
  ]);
  const open = batches.filter((b) => b.status !== "published" && (!source || b.source === source));
  const who = (id: string) => people.find((p) => p.id === id)?.display_name ?? "A learner";
  return (
    <Page title="Review" notice={searchParams}>
      <nav aria-label="Filter by source" className="flex flex-wrap gap-2 text-sm">
        {[["", "All"], ...Object.entries(SOURCES)].map(([key, label]) => (
          <Link key={key} href={key ? `${back}?source=${key}` : back} aria-current={(source ?? "") === key ? "page" : undefined} className="rounded-full border px-3 py-1 aria-[current]:bg-foreground aria-[current]:text-background">{label}</Link>
        ))}
      </nav>
      <Card>
        <Table head={["What", "From", "Status", "Round"]} empty="Nothing to review."
          rows={open.map((b) => [<Link key="t" href={`${back}/${b.id}`} className="underline">{b.topic_brief.split("\n")[0].slice(0, 90)}</Link>, SOURCES[b.source], b.status.replaceAll("_", " "), b.round])} />
      </Card>
      <div id="ideas">
        <Card title="Ideas">
          <Table head={["Who", "Idea", "Where it is", ""]} rows={ideas.map((p) => [
            who(p.user_id),
            <span key="d">{p.description.slice(0, 120)}{p.failure_reason && <span className="block text-destructive">{p.failure_reason}</span>}</span>,
            IDEA_STATE_LABEL[p.state],
            p.state === "awaiting_quote" ? (
              <form key="q" action={quoteAction} className="flex items-end gap-2">
                <Hidden back={back} project={p.id} />
                <Field label="Price ($)" name="price" type="number" min={0} required />
                <Field label="Courses" name="courses" type="number" min={1} defaultValue={2} required />
                <Button size="sm">Send quote</Button>
              </form>
            ) : p.state === "failed" ? (
              <form key="r" action={rerunAction}><Hidden back={back} project={p.id} /><Button size="sm">Run again</Button></form>
            ) : null,
          ])} />
        </Card>
      </div>
    </Page>
  );
}
