import { notFound } from "next/navigation";

import { editArticleAction, endTestAction, rollbackAction, startTestAction } from "@/app/admin/actions";
import { Card, day, Hidden, inputClass, Page, Table, type Notice } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { openTest, recentReaders, results } from "@/lib/admin/ab";
import { articleAnalytics } from "@/lib/admin/analytics";
import { findOne } from "@/lib/db/store";
import { requireAdminViewer } from "@/lib/server/context";

export default async function ArticleAdmin({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Notice }) {
  const id = Number((await params).id);
  const { store, config, clock } = await requireAdminViewer();
  const article = await findOne(store, "article", { id });
  if (!article) notFound();
  const [versions, stats, test, readers] = await Promise.all([
    store.find("article_versions", { where: { article_id: id }, orderBy: "number", desc: true }),
    articleAnalytics(store, id),
    openTest(store, id),
    recentReaders(store, id, clock.now()),
  ]);
  const running = test ? await results(store, config, test.id) : null;
  const back = `/admin/articles/${id}`;
  const older = versions.filter((v) => v.id !== article.current_version_id);
  return (
    <Page title={article.article_name} description={article.slug ?? ""} notice={searchParams}>
      {article.current_version_id && <form action={editArticleAction}><Hidden back={back} article={id} /><Button>Edit</Button></form>}
      <Card title="Readers">
        <Table head={["Opened", "Marked read", "Finished listening", "Highlights", "Questions per reader"]} rows={[[stats.readers, stats.read, stats.listenCompletion === null ? "no listens" : `${stats.listenCompletion}%`, stats.highlights, stats.perReader ?? "none"]]} />
        <h3 className="text-sm font-medium">What people asked</h3>
        <Table head={["Question", "Type"]} rows={stats.questions.map((q) => [q.content, q.type ?? "not sorted"])} />
      </Card>
      <Card title="Versions">
        <Table head={["Version", "Published", "From", ""]} rows={versions.map((v) => [
          v.id === article.current_version_id ? `${v.number} (live)` : v.number, day(v.published_at), v.source,
          v.id === article.current_version_id ? null : (
            <form key="r" action={rollbackAction}><Hidden back={back} article={id} version={v.id} /><Button size="sm" variant="outline">Go back to this</Button></form>
          ),
        ])} />
      </Card>
      <Card title="A/B test">
        {running ? (
          <>
            <Table head={["Version", "Readers", "Questions per reader", ""]} rows={(["A", "B"] as const).map((side) => [side, running[side].readers, running[side].perReader ?? "none", running[side].enough ? "" : "Too few readers to call"])} />
            <form action={endTestAction} className="flex flex-wrap items-center gap-2">
              <Hidden back={back} test={running.test.id} />
              <select name="winner" aria-label="Winner" className={`max-w-40 ${inputClass}`}><option value="A">A wins</option><option value="B">B wins</option></select>
              <Button size="sm">End the test</Button>
            </form>
          </>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">{readers} readers in the last 30 days. A test needs {config.abMinReadersPerVersion * 2}.</p>
            {older.length > 0 && (
              <form action={startTestAction} className="flex flex-wrap items-center gap-2">
                <Hidden back={back} article={id} />
                <select name="version" aria-label="Second version" className={`max-w-60 ${inputClass}`}>{older.map((v) => <option key={v.id} value={v.id}>Version {v.number}</option>)}</select>
                <Button size="sm">Test it against the live one</Button>
              </form>
            )}
          </>
        )}
      </Card>
    </Page>
  );
}
