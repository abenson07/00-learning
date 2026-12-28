import Link from "next/link";

import { quoteAction, rerunAction } from "@/app/admin/actions";
import { Card, Field, Hidden, money, Page, Table, type Notice } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { sharedCandidates } from "@/lib/ideas/flow";
import { IDEA_STATE_LABEL } from "@/lib/ideas/labels";
import { requireAdminViewer } from "@/lib/server/context";

const back = "/admin/ideas";

export default async function Ideas({ searchParams }: { searchParams: Notice }) {
  const { store } = await requireAdminViewer();
  const [ideas, people, usage, shared, batches] = await Promise.all([
    store.find("idea_projects", { orderBy: "created_at", desc: true }),
    store.find("profiles"),
    store.find("ai_usage_events"),
    sharedCandidates(store),
    store.find("content_batches", { where: { source: "idea" } }),
  ]);
  const cost = (id: string) => usage.filter((u) => u.project_id === id).reduce((n, u) => n + (u.cost_microusd ?? 0), 0);
  return (
    <Page title="Ideas" notice={searchParams}>
      <Card>
        <Table head={["Who", "Idea", "Where it is", "AI cost", ""]} rows={ideas.map((p) => {
          const batch = batches.find((b) => b.idea_project_id === p.id && b.status !== "published");
          return [
            people.find((u) => u.id === p.user_id)?.display_name ?? "A learner",
            <span key="d">{p.description.slice(0, 120)}{p.failure_reason && <span className="block text-destructive">{p.failure_reason}</span>}</span>,
            IDEA_STATE_LABEL[p.state],
            money(cost(p.id)),
            p.state === "awaiting_quote" ? (
              <form key="q" action={quoteAction} className="flex items-end gap-2">
                <Hidden back={back} project={p.id} />
                <Field label="Price ($)" name="price" type="number" min={0} required />
                <Field label="Courses" name="courses" type="number" min={1} defaultValue={2} required />
                <Button size="sm">Send quote</Button>
              </form>
            ) : p.state === "failed" ? (
              <form key="r" action={rerunAction}><Hidden back={back} project={p.id} /><Button size="sm">Run again</Button></form>
            ) : batch ? (
              <Link key="b" href={`/admin/review/${batch.id}`} className="underline">Review</Link>
            ) : null,
          ];
        })} />
      </Card>
      <Card title="Shared courses that could join the library">
        <Table head={["Course", ""]} rows={shared.map((t) => [t.title, <Link key="s" href={`/admin/courses/${t.slug}`} className="underline">Settings</Link>])} />
      </Card>
    </Page>
  );
}
