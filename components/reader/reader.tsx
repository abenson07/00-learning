import Link from "next/link";

import { markReadAction } from "@/app/articles/actions";
import { Button } from "@/components/ui/button";
import type { ReaderArticle } from "@/lib/reader/article";

export function Reader({ article, highlightBlock, closeHref }: { article: ReaderArticle; highlightBlock?: string; closeHref?: string }) {
  return (
    <div>
      {closeHref && (
        <div className="mb-3 flex justify-end">
          <Button asChild variant="ghost" size="sm"><Link href={closeHref} scroll={false}>Close</Link></Button>
        </div>
      )}
      {article.kind === "missing" && <p className="text-sm text-muted-foreground">That article doesn&apos;t exist.</p>}
      {article.kind === "locked" && (
        <div>
          <h2 className="text-xl font-semibold">{article.title}</h2>
          <p className="mt-2 text-sm text-muted-foreground">This opens when you reach the lesson that uses it.</p>
        </div>
      )}
      {article.kind === "open" && (
        <div className="space-y-4">
          {article.derivedFrom && (
            <p className="text-sm text-muted-foreground">Derived from <Link href={`/articles/${article.derivedFrom.slug}`} className="underline">{article.derivedFrom.title}</Link></p>
          )}
          <h2 className="text-2xl font-semibold tracking-tight">{article.title}</h2>
          <div className="prose prose-neutral max-w-none dark:prose-invert">
            {article.blocks.map((b) => (
              <div key={b.id} id={b.id} data-block-id={b.id} className={b.id === highlightBlock ? "rounded bg-amber-200/60 px-2 dark:bg-amber-500/20" : undefined} dangerouslySetInnerHTML={{ __html: b.html }} />
            ))}
          </div>
          {article.read ? (
            <p className="text-sm font-medium">✓ You&apos;ve read this</p>
          ) : (
            <form action={markReadAction}>
              <input type="hidden" name="slug" value={article.slug} />
              <Button variant="outline">I&apos;ve read it</Button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
