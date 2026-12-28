import type { Store } from "@/lib/db/store";

export type NotebookItem = { id: string; kind: "highlight" | "note" | "question"; quote: string | null; body: string; detached: boolean; blockId: string | null };
export type NotebookGroup = { articleId: number; slug: string; title: string; items: NotebookItem[] };

/** Everything a person marked, grouped by article. Only their own rows are read. */
export async function loadNotebook(store: Store, userId: string, query = ""): Promise<NotebookGroup[]> {
  const mine = { user_id: userId };
  const [articles, highlights, notes, threads] = await Promise.all([
    store.find("article"),
    store.find("highlights", { where: mine }),
    store.find("notes", { where: mine }),
    store.find("ai_threads", { where: mine }),
  ]);
  const messages = threads.length ? await store.find("ai_messages", { where: { thread_id: threads.map((t) => t.id), role: "user" }, orderBy: "created_at" }) : [];
  const items: (NotebookItem & { articleId: number })[] = [
    ...highlights.map((h) => ({ articleId: h.article_id, id: h.id, kind: "highlight" as const, quote: h.quote, body: "", detached: h.detached, blockId: h.block_id })),
    ...notes.map((n) => {
      const h = highlights.find((x) => x.id === n.highlight_id);
      return { articleId: n.article_id, id: n.id, kind: "note" as const, quote: h?.quote ?? null, body: n.body, detached: h?.detached ?? false, blockId: h?.block_id ?? null };
    }),
    ...messages.map((m) => {
      const t = threads.find((x) => x.id === m.thread_id)!;
      return { articleId: t.article_id, id: m.id, kind: "question" as const, quote: t.quote, body: m.content, detached: false, blockId: highlights.find((h) => h.id === t.highlight_id)?.block_id ?? null };
    }),
  ];
  const q = query.trim().toLowerCase();
  const hits = q ? items.filter((i) => `${i.quote ?? ""} ${i.body}`.toLowerCase().includes(q)) : items;
  return articles
    .map((a) => ({ articleId: a.id, slug: a.slug, title: a.article_name, items: hits.filter((i) => i.articleId === a.id) }))
    .filter((g) => g.items.length > 0);
}
