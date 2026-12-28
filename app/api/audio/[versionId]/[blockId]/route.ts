import { findOne } from "@/lib/db/store";
import { loadArticle } from "@/lib/reader/article";
import { silentWav } from "@/lib/reader/audio";
import { getContext, type Signed } from "@/lib/server/context";

export async function GET(_request: Request, { params }: { params: Promise<{ versionId: string; blockId: string }> }) {
  const { versionId, blockId } = await params;
  const context = await getContext();
  if (!context.viewer || context.flags.listenMode !== true) return new Response(null, { status: 404 });
  const clip = await findOne(context.store, "audio_clips", { article_version_id: versionId, block_id: blockId });
  const version = clip && (await findOne(context.store, "article_versions", { id: versionId }));
  if (!clip || !version) return new Response(null, { status: 404 });
  const article = await loadArticle(context as Signed, String(version.article_id));
  if (article.kind !== "open") return new Response(null, { status: 403 });
  return new Response(silentWav(clip.seconds), { headers: { "Content-Type": "audio/wav", "Cache-Control": "private, max-age=3600" } });
}
