"use server";

import { revalidatePath } from "next/cache";

import { loadArticle, markRead } from "@/lib/reader/article";
import { logReaderEvent } from "@/lib/reader/events";
import { savePosition } from "@/lib/reader/listen-position";
import { createHighlight, deleteHighlight, deleteNote, saveNote, type NewHighlight } from "@/lib/reader/marks";
import { requireViewer } from "@/lib/server/context";

const done = () => revalidatePath("/", "layout");

export async function markReadAction(form: FormData) {
  const context = await requireViewer();
  const article = await loadArticle(context, String(form.get("slug")));
  if (article.kind !== "open") return;
  await markRead(context, article.id, article.versionId);
  await logReaderEvent(context.store, { user_id: context.viewer.id, article_id: article.id, version_id: article.versionId, event: "read_marked" }, context.clock.now());
  done();
}

export async function highlightAction(slug: string, input: NewHighlight) {
  const highlight = await createHighlight(await requireViewer(), slug, input);
  done();
  return highlight.id;
}

export async function deleteHighlightAction(id: string) {
  await deleteHighlight(await requireViewer(), id);
  done();
}

export async function saveNoteAction(slug: string, input: { id?: string; highlightId?: string | null; body: string }) {
  await saveNote(await requireViewer(), slug, input);
  done();
}

export async function deleteNoteAction(id: string) {
  await deleteNote(await requireViewer(), id);
  done();
}

export async function listenAction(slug: string, event: "listen_started" | "listen_paused" | "listen_completed", blockId: string, seconds: number) {
  const context = await requireViewer();
  const article = await loadArticle(context, slug);
  if (article.kind !== "open") return;
  const at = { articleId: article.id, versionId: article.versionId, blockId, seconds };
  await savePosition(context, at);
  await logReaderEvent(context.store, { user_id: context.viewer.id, article_id: article.id, version_id: article.versionId, block_id: blockId, event }, context.clock.now());
}
