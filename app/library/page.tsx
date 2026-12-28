import { Lock } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { cardClass, LearnerShell, PageHeader } from "@/components/layout/learner-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { articleAccess } from "@/lib/reader/access";
import { libraryItems } from "@/lib/reader/library";
import { requireViewer } from "@/lib/server/context";

export default async function LibraryPage({ searchParams }: { searchParams: Promise<{ q?: string; unlocked?: string }> }) {
  const { q = "", unlocked } = await searchParams;
  const { store, viewer, flags, clock } = await requireViewer("/library");
  if (flags.library !== true) notFound();
  const [articles, access] = await Promise.all([
    store.find("article", { orderBy: "article_name" }),
    articleAccess(store, viewer.id, clock.now(), flags.readAhead === true),
  ]);
  const items = libraryItems(articles, access, { admin: viewer.role === "admin", query: q, unlockedOnly: unlocked === "1" });
  const categories = [...new Set(items.map((a) => a.category))].sort();

  return (
    <LearnerShell>
      <PageHeader title="Library" description="Everything you can read. Locked ones open as you reach their lesson." />
      <form className="mb-6 flex flex-wrap items-center gap-3">
        <Input type="search" name="q" defaultValue={q} placeholder="Search titles" aria-label="Search the library" className="max-w-xs" />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="unlocked" value="1" defaultChecked={unlocked === "1"} className="size-4" />Unlocked only</label>
        <Button variant="outline" size="sm">Search</Button>
      </form>
      {items.length === 0 && <p className="text-sm text-muted-foreground">Nothing matches.</p>}
      <div className="space-y-8">
        {categories.map((category) => (
          <section key={category} aria-label={category}>
            <h2 className="mb-3 font-semibold">{category}</h2>
            <ul className="grid gap-3 md:grid-cols-2">
              {items.filter((a) => a.category === category).map((a) => {
                const body = (
                  <div className={`${cardClass} flex h-full gap-3 ${a.open ? "hover:shadow-md" : "opacity-60"}`}>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{a.title}</span>
                      <span className="block text-sm text-muted-foreground">{a.summary}</span>
                    </span>
                    {!a.open && <Lock className="size-4 shrink-0" aria-label="Locked" />}
                  </div>
                );
                return <li key={a.id}>{a.open ? <Link href={`/articles/${a.slug}`}>{body}</Link> : body}</li>;
              })}
            </ul>
          </section>
        ))}
      </div>
    </LearnerShell>
  );
}
