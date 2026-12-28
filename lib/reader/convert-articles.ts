import { insertOne, updateOne, type Store } from "@/lib/db/store";
import { assignBlockIds } from "./block-ids";
import { parseBlocks } from "./blocks";
import { htmlToMarkdown } from "./convert";

/** Returns the slugs that need (or got) a Markdown version 1. Nothing is written unless apply is true. */
export async function convertArticles(store: Store, now: Date, apply: boolean): Promise<string[]> {
  const pending = (await store.find("article")).filter((a) => !a.current_version_id && a.article_content?.trim());
  for (const article of apply ? pending : []) {
    const body = htmlToMarkdown(article.article_content!);
    const version = await insertOne(store, "article_versions", {
      article_id: article.id, number: 1, title: article.article_name, summary: article.article_description ?? "", body_md: body,
      blocks: assignBlockIds(parseBlocks(body), []), source: "converted", published_at: now.toISOString(),
    });
    await updateOne(store, "article", { id: article.id }, { body_md: body, current_version_id: version.id });
  }
  return pending.map((a) => a.slug);
}
