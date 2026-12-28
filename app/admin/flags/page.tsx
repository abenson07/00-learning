import { defaultFlagAction } from "@/app/admin/actions";
import { Card, Hidden, inputClass, Page, Table, type Notice } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { flagTable } from "@/lib/admin/flags";
import { requireAdminViewer } from "@/lib/server/context";

export default async function Flags({ searchParams }: { searchParams: Notice }) {
  const { store } = await requireAdminViewer();
  const rows = await flagTable(store);
  return (
    <Page title="Flags" description="Turn features on or off for everyone. Set one person's on their learner page." notice={searchParams}>
      <Card>
        <Table head={["Feature", "Kind", "Needs", "Set for", "Everyone"]} rows={rows.map((f) => [
          <span key="f"><span className="font-medium">{f.key}</span><span className="block text-muted-foreground">{f.description}</span></span>,
          f.kind, f.dependsOn.join(", "), `${f.people} people`,
          <form key="s" action={defaultFlagAction} className="flex gap-2">
            <Hidden back="/admin/flags" /><input type="hidden" name="key" value={f.key} />
            <select name="value" aria-label={`Default for ${f.key}`} defaultValue={String(f.current)} className={`w-28 ${inputClass}`}>{f.values.map((v) => <option key={String(v)} value={String(v)}>{v === true ? "On" : v === false ? "Off" : v}</option>)}</select>
            <Button size="sm" variant="outline">Save</Button>
          </form>,
        ])} />
      </Card>
    </Page>
  );
}
