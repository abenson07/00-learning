import { Lock } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { cardClass, LearnerShell, PageHeader } from "@/components/layout/learner-shell";
import { articleAccess, canOpen } from "@/lib/reader/access";
import { requireViewer } from "@/lib/server/context";

export default async function LibraryPage() {
  const { store, viewer, flags, clock } = await requireViewer("/library");
  if (flags.library !== true) notFound();
  const [articles, access] = await Promise.all([
    store.find("article", { orderBy: "article_name" }),
    articleAccess(store, viewer.id, clock.now(), flags.readAhead === true),
  ]);
  const published = articles.filter((a) => a.current_version_id);
  const categories = [...new Set(published.map((a) => a.article_category ?? "Other"))].sort();

  return (
    <LearnerShell>
      <PageHeader title="Library" description="Everything you can read. Locked ones open as you reach their lesson." />
      <div className="space-y-8">
        {categories.map((category) => (
          <section key={category} aria-label={category}>
            <h2 className="mb-3 font-semibold">{category}</h2>
            <ul className="grid gap-3 md:grid-cols-2">
              {published.filter((a) => (a.article_category ?? "Other") === category).map((a) => {
                const open = canOpen(access, a, viewer.role === "admin");
                const body = (
                  <div className={`${cardClass} flex h-full gap-3 ${open ? "hover:shadow-md" : "opacity-60"}`}>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{a.article_name}</span>
                      <span className="block text-sm text-muted-foreground">{a.summary}</span>
                    </span>
                    {!open && <Lock className="size-4 shrink-0" aria-label="Locked" />}
                  </div>
                );
                return <li key={a.id}>{open ? <Link href={`/articles/${a.slug}`}>{body}</Link> : body}</li>;
              })}
            </ul>
          </section>
        ))}
      </div>
    </LearnerShell>
  );
}
