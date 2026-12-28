/** One article as this person may see it: a locked article comes back without its text. */
import { findOne } from "@/lib/db/store";
import type { Row } from "@/lib/db/types";
import type { Signed } from "@/lib/server/context";
import { articleAccess, canOpen } from "./access";
import { renderBlockHtml } from "./blocks";
import { variantVersion } from "@/lib/admin/ab";

export type ReaderArticle =
  | { kind: "missing" }
  | { kind: "locked"; title: string }
  | {
      kind: "open";
      id: number;
      slug: string;
      title: string;
      summary: string;
      versionId: string;
      blocks: { id: string; html: string; type: string }[];
      read: boolean;
      derivedFrom: { slug: string; title: string } | null;
      forPlatform: { slug: string; title: string; platform: string }[];
    };

/** Product blocks show for the learner's tools and platforms; with no setup, all show. */
export function visibleBlocks(blocks: Row<"article_versions">["blocks"], products: Set<string> | null) {
  return blocks.filter((b) => !b.product || !products || products.has(b.product));
}

/** "For how to do this on {platform}", only for platforms the learner chose. */
export function platformLines(derivatives: Row<"article">[], products: Row<"products">[], platformIds: string[]) {
  return derivatives
    .filter((d) => d.current_version_id && d.product_id && platformIds.includes(d.product_id))
    .map((d) => ({ slug: d.slug, title: d.article_name, platform: products.find((p) => p.id === d.product_id)?.name ?? "" }));
}

export async function loadArticle(context: Signed, idOrSlug: string): Promise<ReaderArticle> {
  const { store, viewer, flags, clock } = context;
  const article = await findOne(store, "article", /^\d+$/.test(idOrSlug) ? { id: Number(idOrSlug) } : { slug: idOrSlug });
  if (!article?.current_version_id) return { kind: "missing" };
  const access = await articleAccess(store, viewer.id, clock.now(), flags.readAhead === true);
  if (!canOpen(access, article, viewer.role === "admin")) return { kind: "locked", title: article.article_name };
  const variant = await variantVersion(store, viewer.id, article.id, flags.abTesting === true, clock.now());
  const version = (await findOne(store, "article_versions", { id: variant ?? article.current_version_id }))!;
  const [setup, products, reads, base, derivatives] = await Promise.all([
    findOne(store, "learner_setup", { user_id: viewer.id }),
    store.find("products"),
    store.find("article_reads", { where: { user_id: viewer.id, article_id: article.id } }),
    article.derived_from_article_id ? findOne(store, "article", { id: article.derived_from_article_id }) : null,
    store.find("article", { where: { derived_from_article_id: article.id } }),
  ]);
  const ids = [...(setup?.coding_tool_ids ?? []), ...(setup?.platform_ids ?? [])];
  const mine = ids.length ? new Set(products.filter((p) => ids.includes(p.id)).map((p) => p.slug)) : null;
  return {
    kind: "open",
    id: article.id,
    slug: article.slug,
    title: version.title,
    summary: version.summary,
    versionId: version.id,
    blocks: visibleBlocks(version.blocks, mine).map((b) => ({ id: b.id, type: b.type, html: renderBlockHtml(b) })),
    read: reads.some((r) => r.version_id === version.id),
    derivedFrom: base ? { slug: base.slug, title: base.article_name } : null,
    forPlatform: platformLines(derivatives, products, setup?.platform_ids ?? []),
  };
}

export async function markRead({ store, viewer, clock }: Signed, articleId: number, versionId: string) {
  await store.upsert("article_reads", [{ user_id: viewer.id, article_id: articleId, version_id: versionId, read_at: clock.now().toISOString() }], ["user_id", "article_id"]);
}
