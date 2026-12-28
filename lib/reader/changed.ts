import { findOne } from "@/lib/db/store";
import type { Signed } from "@/lib/server/context";

/** What Alex chose to tell readers about, for versions newer than the one they read. */
export async function changeSummaries({ store, viewer, flags }: Signed, articleId: number, currentVersionId: string): Promise<string[]> {
  if (flags.changedSinceRead !== true) return [];
  const read = await findOne(store, "article_reads", { user_id: viewer.id, article_id: articleId });
  if (!read || read.version_id === currentVersionId) return [];
  const versions = await store.find("article_versions", { where: { article_id: articleId }, orderBy: "number" });
  const seen = versions.find((v) => v.id === read.version_id)?.number ?? 0;
  return versions.filter((v) => v.number > seen && v.tell_readers && v.change_summary).map((v) => v.change_summary!);
}
