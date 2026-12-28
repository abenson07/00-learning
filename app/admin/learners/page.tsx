import Link from "next/link";

import { bulkFlagAction } from "@/app/admin/actions";
import { Card, day, Field, Hidden, inputClass, Page, Table } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { listLearners } from "@/lib/admin/learners";
import { FLAGS } from "@/lib/flags/registry";
import { requireAdminViewer } from "@/lib/server/context";

export default async function Learners({ searchParams }: { searchParams: Promise<{ course?: string; sort?: string; error?: string; saved?: string }> }) {
  const { course = "", sort = "name" } = await searchParams;
  const { store, clock, config } = await requireAdminViewer();
  const [rows, tracks] = await Promise.all([listLearners(store, clock.now(), { course, sort }), store.find("tracks", { orderBy: "title" })]);
  const keys = [...tracks.map((t) => `course:${t.slug}`), ...FLAGS.map((f) => f.key)];
  return (
    <Page title="Learners" notice={searchParams}>
      <form className="flex flex-wrap items-end gap-2 text-sm">
        <label>Course<select name="course" defaultValue={course} className={`mt-1 ${inputClass}`}><option value="">All</option>{tracks.map((t) => <option key={t.id} value={t.slug}>{t.title}</option>)}</select></label>
        <label>Sort by<select name="sort" defaultValue={sort} className={`mt-1 ${inputClass}`}><option value="name">Name</option><option value="days">Days left</option></select></label>
        <Button variant="outline">Show</Button>
      </form>
      <form action={bulkFlagAction} className="space-y-4">
        <Hidden back="/admin/learners" />
        <Card>
          <Table head={["", "Name", "Course", "Status", "Days left", "Last seen"]} rows={rows.map((r) => [
            <input key="c" type="checkbox" name="people" value={r.id} aria-label={`Pick ${r.name}`} />,
            <Link key="n" href={`/admin/learners/${r.id}`} className="underline">{r.name}</Link>,
            r.course ?? "none", r.status, r.daysLeft ?? "", day(r.lastSeen),
          ])} />
        </Card>
        <Card title="Set something for the people picked">
          <div className="grid gap-2 sm:grid-cols-3">
            <label className="text-sm font-medium">What<select name="key" className={`mt-1 ${inputClass}`}>{keys.map((k) => <option key={k}>{k}</option>)}</select></label>
            <label className="text-sm font-medium">To<input name="value" list="values" defaultValue="true" className={`mt-1 ${inputClass}`} /><datalist id="values"><option value="true" /><option value="false" /></datalist></label>
            <Field label="For how many days" name="days" type="number" min={1} defaultValue={config.manualFlagDefaultDays} />
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="never" />Never expires</label>
          <Button>Apply</Button>
        </Card>
      </form>
    </Page>
  );
}
