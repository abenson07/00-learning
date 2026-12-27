import DOMPurify from "isomorphic-dompurify";
import Link from "next/link";
import { notFound } from "next/navigation";

import { renderConditionalContent } from "@/lib/articles/parse-conditional-content";
import { getCurrentProfile } from "@/lib/auth/get-current-profile";
import { createClient } from "@/lib/supabase/server";

import { fetchArticleByRouteId } from "@/lib/articles/fetch-article-by-route-id";

type ArticleViewProps = {
  params: Promise<{ id: string }>;
};

export async function ArticleView({ params }: ArticleViewProps) {
  const { id } = await params;
  const [article, profile] = await Promise.all([
    fetchArticleByRouteId(id),
    getCurrentProfile(),
  ]);
  if (!article) notFound();

  const title =
    typeof article.title === "string"
      ? article.title
      : typeof article.article_name === "string"
        ? article.article_name
        : "Untitled article";

  const rawContent =
    typeof article.content === "string"
      ? article.content
      : typeof article.article_content === "string"
        ? article.article_content
        : "No article content available yet.";

  let selectedProductSlug: string | null = null;
  if (profile?.selected_product_id) {
    const supabase = await createClient();
    const { data: product } = await supabase
      .from("products")
      .select("slug")
      .eq("id", profile.selected_product_id)
      .maybeSingle();
    selectedProductSlug = product?.slug ?? null;
  }

  const processedContent = renderConditionalContent(rawContent, selectedProductSlug);
  const safeHtml = DOMPurify.sanitize(processedContent, { USE_PROFILES: { html: true } });

  const derivedFromId =
    typeof article.derived_from_article_id === "number"
      ? article.derived_from_article_id
      : null;

  let baseArticleTitle: string | null = null;
  if (derivedFromId !== null) {
    const supabase = await createClient();
    const { data: base } = await supabase
      .from("article")
      .select("id, article_name, title")
      .eq("id", derivedFromId)
      .maybeSingle();
    if (base) {
      baseArticleTitle =
        typeof (base as Record<string, unknown>).title === "string"
          ? String((base as Record<string, unknown>).title)
          : typeof (base as Record<string, unknown>).article_name === "string"
            ? String((base as Record<string, unknown>).article_name)
            : `Article ${derivedFromId}`;
    }
  }

  return (
    <main className="mx-auto flex min-h-full w-full max-w-6xl flex-col p-4 md:p-6">
      <section className="space-y-4">
        {baseArticleTitle !== null && (
          <p className="text-sm text-muted-foreground">
            Derived from:{" "}
            <Link
              href={`/articles/${derivedFromId}`}
              className="underline hover:text-foreground"
            >
              {baseArticleTitle}
            </Link>
          </p>
        )}
        <h1 className="text-2xl font-semibold">{title}</h1>
        <div
          className="article-body prose prose-neutral mt-2 max-w-none dark:prose-invert prose-headings:scroll-mt-20 prose-a:text-primary"
          dangerouslySetInnerHTML={{ __html: safeHtml }}
        />
      </section>
    </main>
  );
}
