import Link from "next/link";
import { notFound } from "next/navigation";

import { approveAction, commentAction, publishAction, regenerateAction, retryAction } from "@/app/admin/actions";
import { Area, Card, Hidden, Page, Table, type Notice } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { notesFor, titleOf } from "@/lib/content/review";
import { findOne } from "@/lib/db/store";
import { requireAdminViewer } from "@/lib/server/context";

export default async function BatchPage({ params, searchParams }: { params: Promise<{ batchId: string }>; searchParams: Notice }) {
  const { batchId } = await params;
  const { store } = await requireAdminViewer();
  const batch = await findOne(store, "content_batches", { id: batchId });
  if (!batch) notFound();
  const [items, comments] = await Promise.all([
    store.find("content_batch_items", { where: { batch_id: batchId }, orderBy: "position" }),
    store.find("review_comments", { where: { batch_id: batchId } }),
  ]);
  const back = `/admin/review/${batchId}`;
  const open = batch.status !== "published";
  return (
    <Page title={batch.topic_brief.split("\n")[0].slice(0, 90)} description={`Round ${batch.round}, ${batch.status.replaceAll("_", " ")}`} notice={searchParams}>
      {batch.status === "failed" && (
        <Card title="Drafting failed">
          <p className="whitespace-pre-wrap text-sm">{batch.topic_brief}</p>
          <form action={retryAction}><Hidden back={back} batch={batchId} /><Button>Try again</Button></form>
        </Card>
      )}
      <Card title="Items">
        <Table head={["Title", "Type", "State", "Open notes"]} rows={items.map((i) => [
          <Link key="t" href={`${back}/${i.id}`} className="underline">{titleOf(i)}</Link>, i.item_type, i.state.replaceAll("_", " "), notesFor(comments, i.id).length,
        ])} />
        {open && (
          <div className="flex flex-wrap gap-2">
            <form action={regenerateAction}><Hidden back={back} batch={batchId} /><Button variant="outline">Rewrite from my notes</Button></form>
            <form action={approveAction}><Hidden back={back} batch={batchId} /><Button variant="outline">Approve all</Button></form>
            <form action={publishAction}><Hidden back={back} batch={batchId} /><Button>Publish</Button></form>
          </div>
        )}
      </Card>
      {open && (
        <Card title="Note on everything">
          <form action={commentAction} className="space-y-2">
            <Hidden back={back} batch={batchId} scope="batch" />
            <Area label="Applies to every item, including ones added later" name="body" required />
            <fieldset className="text-sm">
              <legend className="font-medium">Except</legend>
              {items.map((i) => <label key={i.id} className="mr-4 inline-flex items-center gap-1"><input type="checkbox" name="except" value={i.id} />{titleOf(i)}</label>)}
            </fieldset>
            <Button size="sm">Add note</Button>
          </form>
          <ul className="space-y-1 text-sm">
            {comments.filter((c) => c.scope === "batch").map((c) => <li key={c.id}>{c.body}{c.round_resolved !== null && <span className="text-muted-foreground"> (done in round {c.round_resolved})</span>}</li>)}
          </ul>
        </Card>
      )}
    </Page>
  );
}
