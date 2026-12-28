import { markCurrentAction, queueStatusAction } from "@/app/admin/actions";
import { Card, day, Hidden, Page, Table, type Notice } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { requireAdminViewer } from "@/lib/server/context";

const back = "/admin/queues";

export default async function Queues({ searchParams }: { searchParams: Notice }) {
  const { store } = await requireAdminViewer();
  const [items, guides] = await Promise.all([
    store.find("content_queue_items", { where: { status: ["open", "in_progress"] }, orderBy: "created_at" }),
    store.find("guides", { orderBy: "name" }),
  ]);
  const button = (label: string) => <Button size="sm" variant="outline">{label}</Button>;
  return (
    <Page title="Queues" notice={searchParams}>
      {(["update_needed", "new_topic"] as const).map((type) => (
        <Card key={type} title={type === "update_needed" ? "Needs updating" : "New topics"}>
          <Table head={["Why", "Since", ""]} empty="All clear." rows={items.filter((i) => i.queue_type === type).map((i) => [
            <span key="w">{i.reason}{i.url && <a href={i.url} rel="noreferrer" target="_blank" className="block break-all underline">{i.url}</a>}</span>,
            day(i.created_at),
            i.guide_id ? (
              <form key="m" action={markCurrentAction}><Hidden back={back} guide={i.guide_id} />{button("Mark current")}</form>
            ) : (
              <span key="d" className="flex gap-2">
                <form action={queueStatusAction}><Hidden back={back} id={i.id} status="resolved" />{button("Done")}</form>
                <form action={queueStatusAction}><Hidden back={back} id={i.id} status="dismissed" />{button("Dismiss")}</form>
              </span>
            ),
          ])} />
        </Card>
      ))}
      <Card title="Guides being watched">
        <Table head={["Guide", "State", "Last checked"]} rows={guides.map((g) => [g.name, g.status.replace("_", " "), day(g.last_checked_at)])} />
      </Card>
    </Page>
  );
}
