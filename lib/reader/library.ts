import type { Row } from "@/lib/db/types";
import { canOpen, type ArticleAccess } from "./access";

export type LibraryItem = { id: number; slug: string; title: string; summary: string; category: string; open: boolean };

/** Search looks at titles and summaries only, so locked text can never be found through it. */
export function libraryItems(articles: Row<"article">[], access: ArticleAccess, { admin = false, query = "", unlockedOnly = false } = {}): LibraryItem[] {
  const q = query.trim().toLowerCase();
  return articles
    .filter((a) => a.current_version_id)
    .map((a) => ({ id: a.id, slug: a.slug, title: a.article_name, summary: a.summary ?? "", category: a.article_category ?? "Other", open: canOpen(access, a, admin) }))
    .filter((a) => (!unlockedOnly || a.open) && (!q || `${a.title} ${a.summary}`.toLowerCase().includes(q)));
}
