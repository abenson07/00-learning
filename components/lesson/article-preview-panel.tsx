"use client";

import * as React from "react";
import Link from "next/link";
import DOMPurify from "isomorphic-dompurify";
import { ExternalLink } from "lucide-react";

import { getArticlePreview } from "@/app/lessons/actions";
import type { ArticlePreview } from "@/app/lessons/actions";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

type ArticlePreviewPanelProps = {
  articleId: string | null;
  onClose: () => void;
};

export function ArticlePreviewPanel({ articleId, onClose }: ArticlePreviewPanelProps) {
  const [article, setArticle] = React.useState<ArticlePreview | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [notFound, setNotFound] = React.useState(false);

  React.useEffect(() => {
    if (!articleId) {
      setArticle(null);
      setNotFound(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    setArticle(null);

    getArticlePreview(articleId).then((result) => {
      if (cancelled) return;
      setLoading(false);
      if (!result) {
        setNotFound(true);
      } else {
        setArticle(result);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [articleId]);

  const safeContent = React.useMemo(() => {
    if (!article?.content) return "";
    return DOMPurify.sanitize(article.content);
  }, [article?.content]);

  return (
    <Sheet open={articleId !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      <SheetContent className="flex flex-col overflow-hidden p-0">
        <SheetHeader className="shrink-0 border-b border-border/80 px-6 py-5 pr-12">
          <SheetTitle className="text-base leading-snug">
            {loading ? (
              <span className="text-muted-foreground">Loading…</span>
            ) : notFound ? (
              <span className="text-muted-foreground">Article not found</span>
            ) : (
              article?.title ?? <span className="text-muted-foreground">Loading…</span>
            )}
          </SheetTitle>
        </SheetHeader>

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-6 py-5">
          {loading && (
            <div className="flex flex-1 items-center justify-center py-12">
              <p className="text-sm text-muted-foreground">Loading article…</p>
            </div>
          )}

          {!loading && notFound && (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 py-12 text-center">
              <p className="text-sm font-medium text-foreground">
                This article isn&apos;t available yet.
              </p>
              <p className="text-[13px] text-muted-foreground">
                Check back later or view other resources.
              </p>
            </div>
          )}

          {!loading && article && (
            <div className="space-y-6">
              {safeContent ? (
                <div
                  className="prose prose-sm max-w-none text-foreground prose-headings:font-semibold prose-headings:text-foreground prose-p:text-[15px] prose-p:leading-relaxed prose-a:text-foreground prose-a:underline prose-code:rounded prose-code:bg-muted prose-code:px-1 prose-code:py-0.5 prose-code:font-mono prose-code:text-[13px]"
                  dangerouslySetInnerHTML={{ __html: safeContent }}
                />
              ) : (
                <p className="text-sm text-muted-foreground">No content available.</p>
              )}

              <div className="border-t border-border/80 pt-4">
                <Link
                  href={`/articles/${encodeURIComponent(articleId ?? article.id)}`}
                  className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
                >
                  Open full article
                  <ExternalLink className="size-3.5" aria-hidden />
                </Link>
              </div>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
