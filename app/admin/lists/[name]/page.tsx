import { notFound } from "next/navigation";

import { listRemoveAction, listSaveAction } from "@/app/admin/actions";
import { Area, Card, Field, Hidden, inputClass, Page, type Notice } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { isList, LISTS, type Field as ListField } from "@/lib/admin/lists";
import { requireAdminViewer } from "@/lib/server/context";

function Input({ field, value }: { field: ListField; value: unknown }) {
  if (field.kind === "bool") return <label className="flex items-center gap-2 text-sm"><input type="checkbox" name={field.name} defaultChecked={value === true} />{field.label}</label>;
  if (field.kind === "long" || field.kind === "lines") return <Area label={field.label} name={field.name} defaultValue={Array.isArray(value) ? value.join("\n") : String(value ?? "")} />;
  if (field.kind === "select") {
    return (
      <label className="block text-sm font-medium">{field.label}
        <select name={field.name} defaultValue={String(value ?? field.options![0])} className={`mt-1 ${inputClass}`}>{field.options!.map((o) => <option key={o} value={o}>{o.replace("_", " ")}</option>)}</select>
      </label>
    );
  }
  return <Field label={field.label} name={field.name} type={field.kind === "number" ? "number" : "text"} defaultValue={String(value ?? "")} />;
}

export default async function ListPage({ params, searchParams }: { params: Promise<{ name: string }>; searchParams: Notice }) {
  const { name } = await params;
  if (!isList(name)) notFound();
  const { store } = await requireAdminViewer();
  const list = LISTS[name];
  const ordered = list.fields.some((f) => f.name === "position");
  const rows = (await store.find(name, ordered ? { orderBy: "position" as never } : {})) as unknown as ({ id: string; name?: string; title?: string } & Record<string, unknown>)[];
  const back = `/admin/lists/${name}`;
  return (
    <Page title={list.title} notice={searchParams}>
      {[...rows, null].map((row) => (
        <Card key={row?.id ?? "new"}>
          <details>
            <summary className="cursor-pointer font-medium">{row ? (row.name ?? row.title) : "Add one"}</summary>
            <form action={listSaveAction} className="mt-3 space-y-2">
              <Hidden back={back} list={name} id={row?.id ?? ""} />
              {list.fields.map((f) => <Input key={f.name} field={f} value={row?.[f.name]} />)}
              <Button size="sm">Save</Button>
            </form>
            {row && <form action={listRemoveAction} className="mt-2"><Hidden back={back} list={name} id={row.id} /><Button size="sm" variant="outline">Delete</Button></form>}
          </details>
        </Card>
      ))}
    </Page>
  );
}
