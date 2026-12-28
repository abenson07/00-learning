import type { Signed } from "@/lib/server/context";

export async function savePosition({ store, viewer, clock }: Signed, at: { articleId: number; versionId: string; blockId: string; seconds: number }) {
  await store.upsert("listen_positions", [{ user_id: viewer.id, article_id: at.articleId, version_id: at.versionId, block_id: at.blockId, seconds: Math.max(0, at.seconds), updated_at: clock.now().toISOString() }], ["user_id", "article_id"]);
}

/** Where to start: the saved block if this version still has it, otherwise the beginning. */
export function resumeAt(clips: { blockId: string }[], saved: { block_id: string; seconds: number } | null) {
  const index = saved ? clips.findIndex((c) => c.blockId === saved.block_id) : -1;
  return index < 0 ? { index: 0, seconds: 0 } : { index, seconds: saved!.seconds };
}
