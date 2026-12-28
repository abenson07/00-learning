import Link from "next/link";

import { markReadAction } from "@/app/articles/actions";
import { ListenPlayer } from "@/components/reader/listen-player";
import { Marks } from "@/components/reader/marks";
import { Button } from "@/components/ui/button";
import type { ReaderArticle } from "@/lib/reader/article";
import { loadExtras } from "@/lib/reader/extras";
import { logReaderEvent } from "@/lib/reader/events";
import type { Signed } from "@/lib/server/context";

type Props = { context: Signed; article: ReaderArticle; highlightBlock?: string; closeHref?: string };

export async function Reader({ context, article, highlightBlock, closeHref }: Props) {
  const { flags, store, viewer, clock } = context;
  let extras = null;
  if (article.kind === "open") {
    extras = await loadExtras(context, article.id, article.versionId, article.blocks.map((b) => b.id));
    await logReaderEvent(store, { user_id: viewer.id, article_id: article.id, version_id: article.versionId, event: highlightBlock ? "passage_link_opened" : "article_opened" }, clock.now());
  }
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
          {article.forPlatform.map((d) => (
            <p key={d.slug} className="text-sm">For how to do this on {d.platform}, read <Link href={`/articles/${d.slug}`} className="underline">{d.title}</Link>.</p>
          ))}
          {extras && extras.changes.length > 0 && (
            <form action={markReadAction} className="rounded-lg border border-sage bg-sage/20 p-3 text-sm">
              <p className="font-semibold">Changed since you read it</p>
              <ul className="my-2 list-disc pl-5">{extras.changes.map((c) => <li key={c}>{c}</li>)}</ul>
              <input type="hidden" name="slug" value={article.slug} />
              <Button size="sm" variant="outline">Got it</Button>
            </form>
          )}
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
          {extras && (
            <>
              <Marks
                key={article.versionId}
                slug={article.slug}
                blockIds={article.blocks.map((b) => b.id)}
                highlights={extras.highlights}
                notes={extras.notes}
                chat={extras.chat}
                can={{ highlights: flags.highlights === true, notes: flags.notes === true, ask: flags.highlightAsk === true, chat: flags.articleChat === true }}
              />
              {extras.clips.length > 0 && <ListenPlayer slug={article.slug} title={article.title} clips={extras.clips} resume={extras.resume} />}
            </>
          )}
        </div>
      )}
    </div>
  );
}
