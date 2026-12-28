import Link from "next/link";

import { Card, inputClass, money, Page, Table } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { aiSpend, courseAnalytics } from "@/lib/admin/analytics";
import { requireAdminViewer } from "@/lib/server/context";

export default async function Analytics({ searchParams }: { searchParams: Promise<{ course?: string }> }) {
  const { course } = await searchParams;
  const { store } = await requireAdminViewer();
  const tracks = await store.find("tracks", { where: { is_published: true }, orderBy: "title" });
  const slug = course ?? tracks[0]?.slug ?? "";
  const [stats, spend, articles] = await Promise.all([courseAnalytics(store, slug), aiSpend(store), store.find("article", { orderBy: "slug" })]);
  return (
    <Page title="Analytics">
      <form className="flex items-end gap-2 text-sm">
        <label>Course<select name="course" defaultValue={slug} className={`mt-1 ${inputClass}`}>{tracks.map((t) => <option key={t.id} value={t.slug}>{t.title}</option>)}</select></label>
        <Button variant="outline">Show</Button>
      </form>
      {stats && (
        <Card title={`${stats.title}: ${stats.enrolled} enrolled`}>
          <Table head={["Lesson", "Started", "Finished", "Slowest step"]} rows={stats.lessons.map((l) => [
            `${l.number}. ${l.title}`, l.started, l.finished, l.slowest ? `${l.slowest.number}. ${l.slowest.title} (${Math.round(l.slowest.minutes!)} min)` : "",
          ])} />
          <h3 className="text-sm font-medium">Most missed questions</h3>
          <Table head={["Question", "Times missed"]} rows={stats.missed.map((m) => [m.text, m.missed])} />
        </Card>
      )}
      <Card title="AI spend">
        <p className="text-sm">{money(spend.totalMicro)} in total, {money(spend.intakeMicro)} of it planning chats.{spend.unknownCalls > 0 && ` ${spend.unknownCalls} calls had no price.`}</p>
        <Table head={["Day", "For", "Model", "Calls", "Tokens", "Cost"]} rows={spend.rows.map((r) => [r.day, r.purpose, r.model, r.calls, r.tokens, money(r.costMicro)])} />
      </Card>
      <Card title="Articles">
        <ul className="grid gap-1 text-sm sm:grid-cols-2">
          {articles.filter((a) => a.current_version_id).map((a) => <li key={a.id}><Link href={`/admin/articles/${a.id}`} className="underline">{a.article_name}</Link></li>)}
        </ul>
      </Card>
    </Page>
  );
}
