import Link from "next/link";

import { Card, Page, Table } from "@/components/admin/ui";
import { requireAdminViewer } from "@/lib/server/context";

const SOURCES = { alex_text: "Written from your notes", new_course: "New course", idea: "Learner idea", edit: "Edit" };
const back = "/admin/review";

export default async function ReviewQueue({ searchParams }: { searchParams: Promise<{ source?: string; error?: string; saved?: string }> }) {
  const { source } = await searchParams;
  const { store } = await requireAdminViewer();
  const batches = await store.find("content_batches", { orderBy: "created_at", desc: true });
  const open = batches.filter((b) => b.status !== "published" && (!source || b.source === source));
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
    </Page>
  );
}
