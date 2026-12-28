/** Highlights and notes. Every read and write is limited to the signed-in person's own rows. */
import { findOne, insertOne, updateOne } from "@/lib/db/store";
import type { Signed } from "@/lib/server/context";
import { loadArticle } from "./article";
import { blockPlainText } from "./blocks";
import { logReaderEvent } from "./events";
import { quoteFor } from "./selection";

async function openArticle(context: Signed, slug: string) {
  const article = await loadArticle(context, slug);
  if (article.kind !== "open") throw new Error("That article isn't open.");
  const version = (await findOne(context.store, "article_versions", { id: article.versionId }))!;
  return { article, texts: version.blocks.map((b) => ({ id: b.id, text: blockPlainText(b) })) };
}

const need = (context: Signed, flag: string) => {
  if (context.flags[flag] !== true) throw new Error("That isn't available.");
};

export type NewHighlight = { blockId: string; startOffset: number; endBlockId: string; endOffset: number; quote: string };

export async function createHighlight(context: Signed, slug: string, input: NewHighlight) {
  need(context, "highlights");
  const { article, texts } = await openArticle(context, slug);
  const { store, viewer, clock } = context;
  const known = (id: string) => texts.some((t) => t.id === id);
  if (!known(input.blockId) || !known(input.endBlockId)) throw new Error("That passage isn't in this article.");
  // The browser's words are what the person saw; the server's text is the fallback.
  const quote = input.quote.trim().slice(0, 2000) || quoteFor(texts, input.blockId, input.startOffset, input.endBlockId, input.endOffset);
  if (!quote) throw new Error("Select some text first.");
  const row = await insertOne(store, "highlights", {
    user_id: viewer.id, article_id: article.id, version_id: article.versionId, block_id: input.blockId, end_block_id: input.endBlockId,
    start_offset: input.startOffset, end_offset: input.endOffset, quote, created_at: clock.now().toISOString(),
  });
  await logReaderEvent(store, { user_id: viewer.id, article_id: article.id, version_id: article.versionId, block_id: input.blockId, event: "highlight_created", details: { length: quote.length } }, clock.now());
  return row;
}

/** A note on a deleted highlight stays on the article. */
export async function deleteHighlight(context: Signed, id: string) {
  const { store, viewer, clock } = context;
  const highlight = await findOne(store, "highlights", { id, user_id: viewer.id });
  if (!highlight) return;
  await store.update("notes", { highlight_id: id, user_id: viewer.id }, { highlight_id: null });
  await store.update("ai_threads", { highlight_id: id, user_id: viewer.id }, { highlight_id: null });
  await store.remove("highlights", { id, user_id: viewer.id });
  await logReaderEvent(store, { user_id: viewer.id, article_id: highlight.article_id, block_id: highlight.block_id, event: "highlight_deleted" }, clock.now());
}

export async function saveNote(context: Signed, slug: string, input: { id?: string; highlightId?: string | null; body: string }) {
  need(context, "notes");
  const { article } = await openArticle(context, slug);
  const { store, viewer, clock } = context;
  const body = input.body.trim().slice(0, 5000);
  if (!body) throw new Error("Write something first.");
  const now = clock.now().toISOString();
  const base = { user_id: viewer.id, article_id: article.id, event: input.id ? ("note_edited" as const) : ("note_created" as const) };
  await logReaderEvent(store, { ...base, details: { length: body.length } }, clock.now());
  if (input.id) return updateOne(store, "notes", { id: input.id, user_id: viewer.id }, { body, updated_at: now });
  const highlight = input.highlightId ? await findOne(store, "highlights", { id: input.highlightId, user_id: viewer.id }) : null;
  return insertOne(store, "notes", { user_id: viewer.id, article_id: article.id, highlight_id: highlight?.id ?? null, body, created_at: now, updated_at: now });
}

export async function deleteNote(context: Signed, id: string) {
  const { store, viewer, clock } = context;
  const note = await findOne(store, "notes", { id, user_id: viewer.id });
  if (!note) return;
  await store.remove("notes", { id, user_id: viewer.id });
  await logReaderEvent(store, { user_id: viewer.id, article_id: note.article_id, event: "note_deleted" }, clock.now());
}
