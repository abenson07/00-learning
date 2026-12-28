/** New versions of articles and courses. Publishing never edits an old version. */
import { findOne, insertOne, updateOne, type Store } from "@/lib/db/store";
import type { LessonPlanContent } from "@/lib/curriculum/lesson-plan-data";
import { assignBlockIds } from "@/lib/reader/block-ids";
import { blockPlainText, parseBlocks } from "@/lib/reader/blocks";
import type { SpeechService } from "@/lib/services/speech";

export type ArticleDraft = { title: string; summary: string; body: string; changeSummary?: string | null; tellReaders?: boolean; source?: string };

export async function publishArticle(store: Store, speech: SpeechService, articleId: number, draft: ArticleDraft, now: Date, voice = "stand-in") {
  const article = await findOne(store, "article", { id: articleId });
  if (!article) throw new Error("No such article.");
  if (!draft.body.trim() || !draft.title.trim()) throw new Error("An article needs a title and text.");
  const versions = await store.find("article_versions", { where: { article_id: articleId }, orderBy: "number" });
  const current = versions.find((v) => v.id === article.current_version_id);
  const blocks = assignBlockIds(parseBlocks(draft.body), current?.blocks ?? []);
  const version = await insertOne(store, "article_versions", {
    article_id: articleId, number: (versions.at(-1)?.number ?? 0) + 1, title: draft.title, summary: draft.summary, body_md: draft.body, blocks,
    change_summary: draft.changeSummary?.trim() || null, tell_readers: Boolean(draft.tellReaders && draft.changeSummary?.trim()),
    state: "published", published_at: now.toISOString(), source: draft.source ?? "admin",
  });
  // Audio exists before anyone presses play.
  const clips = await speech.speak(version.id, blocks.map((b) => ({ id: b.id, text: blockPlainText(b) })), voice);
  if (clips.length) {
    await store.insert("audio_clips", clips.map((c) => ({ article_version_id: version.id, block_id: c.blockId, path: c.path, seconds: c.seconds, voice: c.voice })));
  }
  if (current) await store.update("article_versions", { id: current.id }, { state: "superseded" });
  await updateOne(store, "article", { id: articleId }, { article_name: draft.title, article_description: draft.summary, summary: draft.summary, body_md: draft.body, current_version_id: version.id });
  return version;
}

export async function publishCourse(store: Store, slug: string, content: LessonPlanContent, now: Date, source = "admin") {
  const track = await findOne(store, "tracks", { slug });
  if (!track) throw new Error("No such course.");
  if (!content.lessons?.length) throw new Error("A course needs at least one lesson.");
  const versions = await store.find("lesson_plan_versions", { where: { lesson_plan_slug: slug }, orderBy: "number" });
  await store.upsert("lesson_plans", [{ slug, title: content.title, description: content.description, content, track_id: track.id, updated_at: now.toISOString() }], ["slug"]);
  const version = await insertOne(store, "lesson_plan_versions", { lesson_plan_slug: slug, number: (versions.at(-1)?.number ?? 0) + 1, content, state: "published", published_at: now.toISOString(), source });
  if (track.published_version_id) {
    // Quizzes travel with their lessons to the new version.
    const quizzes = await store.find("quizzes", { where: { lesson_plan_version_id: track.published_version_id } });
    for (const quiz of quizzes.filter((q) => content.lessons.some((l) => l.id === q.lesson_id))) {
      const copy = await insertOne(store, "quizzes", { lesson_plan_version_id: version.id, lesson_id: quiz.lesson_id });
      const questions = await store.find("quiz_questions", { where: { quiz_id: quiz.id }, orderBy: "position" });
      if (questions.length) await store.insert("quiz_questions", questions.map((q) => ({ ...q, id: crypto.randomUUID(), quiz_id: copy.id })));
    }
    await store.update("lesson_plan_versions", { id: track.published_version_id }, { state: "superseded" });
  }
  await updateOne(store, "tracks", { slug }, { published_version_id: version.id, updated_at: now.toISOString() });
  return version;
}

/** Going back is publishing the old words again as a new version. */
export async function rollbackArticle(store: Store, speech: SpeechService, articleId: number, versionId: string, now: Date) {
  const old = await findOne(store, "article_versions", { id: versionId, article_id: articleId });
  if (!old) throw new Error("No such version.");
  return publishArticle(store, speech, articleId, { title: old.title, summary: old.summary, body: old.body_md, source: `rollback to ${old.number}` }, now);
}
