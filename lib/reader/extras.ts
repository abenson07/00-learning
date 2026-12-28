/** The person's own marks, chat and audio for one open article. */
import { findOne } from "@/lib/db/store";
import type { Signed } from "@/lib/server/context";
import { blockPlainText } from "./blocks";
import { changeSummaries } from "./changed";
import { resumeAt } from "./listen-position";
import { reanchor } from "./reanchor";

export async function loadExtras(context: Signed, articleId: number, versionId: string, visibleBlockIds: string[]) {
  const { store, viewer, flags } = context;
  const mine = { user_id: viewer.id, article_id: articleId };
  const version = (await findOne(store, "article_versions", { id: versionId }))!;
  const texts = version.blocks.map((b) => ({ id: b.id, text: blockPlainText(b) }));

  let highlights = flags.highlights === true ? await store.find("highlights", { where: mine, orderBy: "created_at" }) : [];
  // Carry highlights onto the current version, or mark them as changed.
  highlights = await Promise.all(
    highlights.map(async (h) => {
      if (h.version_id === versionId) return h;
      const moved = reanchor({ blockId: h.block_id, startOffset: h.start_offset, endBlockId: h.end_block_id, endOffset: h.end_offset, quote: h.quote }, texts);
      const patch = moved
        ? { version_id: versionId, block_id: moved.blockId, end_block_id: moved.endBlockId, start_offset: moved.startOffset, end_offset: moved.endOffset, detached: false }
        : { detached: true };
      if (h.detached !== patch.detached || moved) await store.update("highlights", { id: h.id, user_id: viewer.id }, patch);
      return { ...h, ...patch };
    }),
  );

  const [notes, thread, clips, saved] = await Promise.all([
    flags.notes === true ? store.find("notes", { where: mine, orderBy: "created_at" }) : [],
    flags.articleChat === true ? findOne(store, "ai_threads", { ...mine, kind: "chat" }) : null,
    flags.listenMode === true ? store.find("audio_clips", { where: { article_version_id: versionId } }) : [],
    findOne(store, "listen_positions", mine),
  ]);
  const messages = thread ? await store.find("ai_messages", { where: { thread_id: thread.id }, orderBy: "created_at" }) : [];
  const ordered = visibleBlockIds.map((id) => clips.find((c) => c.block_id === id)).filter((c) => c !== undefined);
  const list = ordered.map((c) => ({ blockId: c.block_id, src: c.path.startsWith("placeholder/") ? `/api/audio/${versionId}/${c.block_id}` : c.path, seconds: c.seconds }));

  return {
    highlights: highlights.map((h) => ({ id: h.id, blockId: h.block_id, endBlockId: h.end_block_id, startOffset: h.start_offset, endOffset: h.end_offset, quote: h.quote, detached: h.detached })),
    notes: notes.map((n) => ({ id: n.id, highlightId: n.highlight_id, body: n.body })),
    chat: messages.map((m) => ({ role: m.role, content: m.content })),
    clips: list,
    resume: resumeAt(list, saved),
    changes: await changeSummaries(context, articleId, versionId),
  };
}

export type Extras = Awaited<ReturnType<typeof loadExtras>>;
