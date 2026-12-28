import Link from "next/link";

import { editArticleAction } from "@/app/admin/actions";
import { Card, day, Hidden, Page, Table, type Notice } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/courses/queries";
import { requireAdminViewer } from "@/lib/server/context";

export default async function CoursesAdmin({ searchParams }: { searchParams: Notice }) {
  const { store } = await requireAdminViewer();
  const [tracks, articles] = await Promise.all([store.find("tracks", { orderBy: "title" }), store.find("article", { orderBy: "slug" })]);
  return (
    <Page title="Courses and articles" notice={searchParams}>
      <Card title="Courses">
        <Table head={["Course", "Price", "Live", "Updated"]} rows={tracks.map((t) => [
          <Link key="t" href={`/admin/courses/${t.slug}`} className="underline">{t.title}</Link>, formatPrice(t.price_cents), t.is_published ? "Yes" : "No", day(t.updated_at),
        ])} />
      </Card>
      <Card title="Articles">
        <Table head={["Article", "Title", ""]} rows={articles.map((a) => [
          a.slug,
          <Link key="t" href={`/admin/articles/${a.id}`} className="underline">{a.article_name}</Link>,
          a.current_version_id ? (
            <form key="e" action={editArticleAction}><Hidden back="/admin/courses" article={a.id} /><Button size="sm" variant="outline">Edit</Button></form>
          ) : "No text yet",
        ])} />
      </Card>
    </Page>
  );
}
