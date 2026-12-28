import Link from "next/link";
import { notFound } from "next/navigation";

import { approveAction, commentAction, saveArticleAction } from "@/app/admin/actions";
import { LessonForm } from "@/components/admin/lesson-form";
import { MarkdownEditor } from "@/components/admin/markdown-editor";
import { Area, Card, Field, Hidden, inputClass, Page, type Notice } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { articleContent, fingerprint, lessonContent } from "@/lib/content/drafts";
import { notesFor, titleOf } from "@/lib/content/review";
import { findOne } from "@/lib/db/store";
import { assignBlockIds } from "@/lib/reader/block-ids";
import { blockPlainText, parseBlocks, renderBlockHtml } from "@/lib/reader/blocks";
import { requireAdminViewer } from "@/lib/server/context";
import { getSpeech } from "@/lib/services/speech";

export default async function ItemPage({ params, searchParams }: { params: Promise<{ batchId: string; itemId: string }>; searchParams: Notice }) {
  const { batchId, itemId } = await params;
  const { store } = await requireAdminViewer();
  const item = await findOne(store, "content_batch_items", { id: itemId, batch_id: batchId });
  if (!item) notFound();
  const [comments, tools, guides, batch] = await Promise.all([
    store.find("review_comments", { where: { batch_id: batchId } }),
    store.find("products", { where: { kind: "coding_tool" } }),
    store.find("guides"),
    findOne(store, "content_batches", { id: batchId }),
  ]);
  const notes = notesFor(comments, itemId);
  const back = `/admin/review/${batchId}/${itemId}`;
  const seen = fingerprint(item.draft_content);
  const live = item.state === "published";

  // Line notes attach to article blocks, or to lesson steps.
  let lines: { id: string; html?: string; text: string; seconds?: number }[] = [];
  let editor: React.ReactNode;
  if (item.item_type === "lesson") {
    const lesson = lessonContent(item.draft_content);
    lines = lesson.steps.map((s) => ({ id: s.id!, text: `${s.number}. ${s.title}: ${s.content}` }));
    editor = <LessonForm lesson={lesson} tools={tools} guides={guides} back={back} item={itemId} seen={seen} />;
  } else {
    const article = articleContent(item.draft_content);
    const blocks = assignBlockIds(parseBlocks(article.body), []);
    const clips = await getSpeech().speak("draft", blocks.map((b) => ({ id: b.id, text: blockPlainText(b) })), "stand-in");
    lines = blocks.map((b) => ({ id: b.id, html: renderBlockHtml(b), text: blockPlainText(b), seconds: clips.find((c) => c.blockId === b.id)?.seconds }));
    editor = (
      <form action={saveArticleAction} className="space-y-3">
        <Hidden back={back} item={itemId} seen={seen} />
        <Field label="Title" name="title" defaultValue={article.title} required />
        <Field label="Summary" name="summary" defaultValue={article.summary} />
        <Field label="Category" name="category" defaultValue={article.category} />
        <MarkdownEditor key={seen} name="body" initial={article.body} />
        <Button>Save</Button>
      </form>
    );
  }

  return (
    <Page title={titleOf(item)} description={`${item.item_type}, ${item.state.replaceAll("_", " ")}`} notice={searchParams}>
      <p className="text-sm"><Link href={`/admin/review/${batchId}`} className="underline">Back to the batch</Link></p>
      {notes.length > 0 && (
        <Card title="Open notes">
          <ul className="space-y-1 text-sm">{notes.map((n) => <li key={n.id}>{n.quote && <q className="mr-1 text-muted-foreground">{n.quote.slice(0, 60)}</q>}{n.body}</li>)}</ul>
        </Card>
      )}
      {!live && batch?.source !== "idea" && <Card title="Edit">{editor}</Card>}
      {batch?.source === "idea" && <p className="text-sm text-muted-foreground">This is a learner&apos;s course. Change it by leaving notes.</p>}
      <Card title={item.item_type === "lesson" ? "Note on a step" : "Read or listen, and leave notes"}>
        <ul className="space-y-3">
          {lines.map((line) => (
            <li key={line.id} className="border-b border-border/60 pb-3 last:border-0">
              {line.html ? <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: line.html }} /> : <p className="text-sm">{line.text}</p>}
              {line.seconds && <audio controls preload="none" src={`/api/admin/audio?seconds=${line.seconds}`} aria-label={`Listen: ${line.text.slice(0, 40)}`} className="mt-1 h-8 w-full max-w-sm" />}
              <details className="mt-1">
                <summary className="cursor-pointer text-xs text-muted-foreground">Add a note here</summary>
                <form action={commentAction} className="mt-2 space-y-2">
                  <Hidden back={back} batch={batchId} item={itemId} block={line.id} quote={line.text.slice(0, 200)} />
                  <textarea name="body" required aria-label="Note" rows={2} className={inputClass} />
                  <Button size="sm">Add note</Button>
                </form>
              </details>
            </li>
          ))}
        </ul>
      </Card>
      {!live && (
        <Card title="The whole item">
          <form action={commentAction} className="space-y-2">
            <Hidden back={back} batch={batchId} item={itemId} />
            <Area label="Note" name="body" required />
            <Button size="sm">Add note</Button>
          </form>
          <form action={approveAction}><Hidden back={back} batch={batchId} item={itemId} /><Button>Approve</Button></form>
        </Card>
      )}
    </Page>
  );
}
