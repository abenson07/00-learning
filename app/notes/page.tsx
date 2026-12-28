import Link from "next/link";
import { notFound } from "next/navigation";

import { cardClass, LearnerShell, PageHeader } from "@/components/layout/learner-shell";
import { Input } from "@/components/ui/input";
import { loadNotebook } from "@/lib/reader/notebook";
import { requireViewer } from "@/lib/server/context";

const LABEL = { highlight: "Highlight", note: "Note", question: "Question" };

export default async function NotesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const { store, viewer, flags } = await requireViewer("/notes");
  if (flags.notebook !== true) notFound();
  const groups = await loadNotebook(store, viewer.id, q);
  return (
    <LearnerShell>
      <PageHeader title="My notes" description="Only you can see your highlights and notes." />
      <form className="mb-6 max-w-md">
        <Input type="search" name="q" defaultValue={q} placeholder="Search" aria-label="Search your notes" />
      </form>
      {groups.length === 0 && <p className="text-sm text-muted-foreground">{q ? "Nothing matches." : "Highlight something while you read and it shows up here."}</p>}
      <div className="space-y-8">
        {groups.map((group) => (
          <section key={group.articleId} aria-label={group.title}>
            <h2 className="mb-3 font-semibold">{group.title}</h2>
            <ul className="space-y-2">
              {group.items.map((item) => (
                <li key={item.id}>
                  <Link href={`/articles/${group.slug}${item.blockId ? `?block=${item.blockId}` : ""}`} className={`${cardClass} block hover:shadow-md`}>
                    <p className="text-xs text-muted-foreground">{LABEL[item.kind]}{item.detached ? " · This passage changed" : ""}</p>
                    {item.quote && <blockquote className="mt-1 border-l-2 border-sage pl-3 text-sm italic">{item.quote}</blockquote>}
                    {item.body && <p className="mt-1 text-sm">{item.body}</p>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </LearnerShell>
  );
}
