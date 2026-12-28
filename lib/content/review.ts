/** Comments, rounds of rewriting, approval and publishing a batch. */
import { findOne, insertOne, updateOne, type Store } from "@/lib/db/store";
import type { Config } from "@/lib/config/registry";
import type { Row } from "@/lib/db/types";
import { DRAFT_INSTRUCTIONS } from "@/lib/content-gen/generate-batch";
import type { LessonPlanContent } from "@/lib/curriculum/lesson-plan-data";
import type { AIService } from "@/lib/services/ai/types";
import { recordUsage } from "@/lib/services/ai/usage";
import type { SpeechService } from "@/lib/services/speech";
import { articleContent, lessonContent, type LessonDraft } from "./drafts";
import { moveContent } from "./lifecycle";
import { publishArticle, publishCourse } from "./publish";

export type NewComment = Partial<Pick<Row<"review_comments">, "item_id" | "block_id" | "quote" | "audio_seconds" | "exceptions">> & { scope: "line" | "item" | "batch"; body: string };

export async function addComment(store: Store, batchId: string, comment: NewComment, now: Date) {
  const batch = await findOne(store, "content_batches", { id: batchId });
  if (!batch) throw new Error("No such batch.");
  if (!comment.body.trim()) throw new Error("Write a note first.");
  return insertOne(store, "review_comments", { batch_id: batchId, ...comment, body: comment.body.trim(), round_created: batch.round, created_at: now.toISOString() });
}

/** Open notes that apply to an item. A batch note reaches every item not excluded, including later ones. */
export function notesFor(comments: Row<"review_comments">[], itemId: string) {
  return comments.filter((c) => c.round_resolved === null && (c.scope === "batch" ? !c.exceptions.includes(itemId) : c.item_id === itemId));
}

/** Where a listening note belongs: the block playing at that moment. */
export function blockAt(clips: { blockId: string; seconds: number }[], seconds: number): string | null {
  let end = 0;
  for (const clip of clips) {
    end += clip.seconds;
    if (seconds < end) return clip.blockId;
  }
  return clips.at(-1)?.blockId ?? null;
}

export async function regenerate(store: Store, ai: AIService, config: Config, batchId: string, adminId: string, now: Date) {
  const batch = (await findOne(store, "content_batches", { id: batchId }))!;
  const comments = await store.find("review_comments", { where: { batch_id: batchId } });
  const items = await store.find("content_batch_items", { where: { batch_id: batchId }, orderBy: "position" });
  const used = new Set<string>();
  for (const item of items) {
    const notes = notesFor(comments, item.id);
    if (!notes.length || item.state !== "in_review") continue;
    await updateOne(store, "content_batch_items", { id: item.id }, { state: moveContent(item.state, "requestChanges") });
    try {
      const brief = `Rewrite this ${item.item_type} following the notes. Return one item.\n\nNOTES:\n${notes.map((n) => `- ${n.quote ? `"${n.quote}": ` : ""}${n.body}`).join("\n")}\n\nDRAFT:\n${JSON.stringify(item.draft_content)}`;
      const reply = await ai.draftContent({ instructions: DRAFT_INSTRUCTIONS, brief });
      await recordUsage(store, config, reply, { userId: adminId, purpose: "content", projectId: batch.idea_project_id, now });
      const next = reply.output.items.find((i) => i.type === item.item_type);
      if (!next) throw new Error("The rewrite came back without this item.");
      await updateOne(store, "content_batch_items", { id: item.id }, { draft_content: next.content, previous_content: item.draft_content, state: "in_review", review_status: "pending" });
      notes.forEach((n) => used.add(n.id));
    } catch (error) {
      // Back to review with the notes still open.
      await updateOne(store, "content_batch_items", { id: item.id }, { state: "in_review" });
      throw error;
    }
  }
  if (used.size) await store.update("review_comments", { id: [...used] }, { round_resolved: batch.round });
  await updateOne(store, "content_batches", { id: batchId }, { round: batch.round + 1 });
}

/** Approves one item or all of them. Anything being rewritten is skipped and returned. */
export async function approve(store: Store, batchId: string, itemId?: string): Promise<string[]> {
  const items = await store.find("content_batch_items", { where: { batch_id: batchId, ...(itemId ? { id: itemId } : {}) } });
  const skipped: string[] = [];
  for (const item of items) {
    if (item.state === "draft") await updateOne(store, "content_batch_items", { id: item.id }, { state: moveContent("draft", "submit") });
    else if (item.state === "revising") {
      skipped.push(titleOf(item));
      continue;
    } else if (item.state !== "in_review") continue;
    await updateOne(store, "content_batch_items", { id: item.id }, { state: "approved", review_status: "approved" });
  }
  const all = await store.find("content_batch_items", { where: { batch_id: batchId } });
  if (all.every((i) => i.state === "approved")) await updateOne(store, "content_batches", { id: batchId }, { status: "approved" });
  return skipped;
}

export const titleOf = (item: Row<"content_batch_items">) => String(item.draft_content.title ?? "Untitled");

const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "item";

/** Everything goes live together, or nothing does: all items are checked before the first write. */
export async function publishBatch(store: Store, speech: SpeechService, batchId: string, now: Date) {
  const batch = await findOne(store, "content_batches", { id: batchId });
  if (!batch) throw new Error("No such batch.");
  const items = await store.find("content_batch_items", { where: { batch_id: batchId }, orderBy: "position" });
  const waiting = items.filter((i) => i.state !== "approved");
  if (!items.length || waiting.length) throw new Error(`Not approved yet: ${waiting.map(titleOf).join(", ") || "nothing to publish"}.`);

  const articles = items.filter((i) => i.item_type === "article").map((item) => ({ item, content: articleContent(item.draft_content) }));
  const lessons = items.filter((i) => i.item_type === "lesson").map((item) => ({ item, lesson: lessonContent(item.draft_content) }));
  const bad = [...articles.filter((a) => !a.content.title || !a.content.body.trim()).map((a) => a.item), ...lessons.filter((l) => !l.lesson.title || !l.lesson.steps.length).map((l) => l.item)];
  if (bad.length) throw new Error(`Missing a title or content: ${bad.map(titleOf).join(", ")}.`);

  const track = batch.track_id ? await findOne(store, "tracks", { id: batch.track_id }) : null;
  if (lessons.length && !track) throw new Error("These lessons aren't attached to a course.");

  for (const { item, content } of articles) {
    let articleId = (item.target as { articleId?: number }).articleId;
    if (!articleId) {
      const taken = new Set((await store.find("article")).map((a) => a.slug));
      let slug = slugify(content.title);
      for (let n = 2; taken.has(slug); n++) slug = `${slugify(content.title)}-${n}`;
      articleId = (await insertOne(store, "article", { slug, article_name: content.title, article_category: content.category, article_number: slug, proficiency_slugs: [] })).id;
    }
    const version = await publishArticle(store, speech, articleId, { title: content.title, summary: content.summary, body: content.body, source: batch.source }, now);
    await updateOne(store, "content_batch_items", { id: item.id }, { state: "published", published_version_id: version.id, target: { ...item.target, articleId } });
  }
  if (lessons.length && track) await publishLessons(store, track, lessons, batch, now);
  await updateOne(store, "content_batches", { id: batchId }, { status: "published" });
}

async function publishLessons(store: Store, track: Row<"tracks">, lessons: { item: Row<"content_batch_items">; lesson: LessonDraft }[], batch: Row<"content_batches">, now: Date) {
  const plan = await findOne(store, "lesson_plans", { slug: track.slug });
  const content: LessonPlanContent = plan ? structuredClone(plan.content) : { id: track.slug, title: track.title, description: track.description, lessons: [] };
  const quizzes: { lessonId: string; quiz: NonNullable<LessonDraft["quiz"]> }[] = [];
  for (const { item, lesson } of lessons) {
    const { quiz, ...rest } = lesson;
    const target = (item.target as { lessonId?: string }).lessonId;
    const at = target ? content.lessons.findIndex((l) => l.id === target) : -1;
    if (at >= 0) content.lessons[at] = { ...rest, id: target!, number: content.lessons[at].number };
    else {
      const number = content.lessons.reduce((n, l) => Math.max(n, l.number), 0) + 1;
      content.lessons.push({ ...rest, id: `lesson-${String(number).padStart(2, "0")}`, number });
    }
    if (quiz) quizzes.push({ lessonId: at >= 0 ? target! : content.lessons.at(-1)!.id, quiz });
  }
  const version = await publishCourse(store, track.slug, content, now, batch.source);
  for (const { lessonId, quiz } of quizzes) {
    const row = (await findOne(store, "quizzes", { lesson_plan_version_id: version.id, lesson_id: lessonId })) ?? (await insertOne(store, "quizzes", { lesson_plan_version_id: version.id, lesson_id: lessonId }));
    await store.remove("quiz_questions", { quiz_id: row.id });
    const questions = quiz.filter((q) => q.text.trim() && q.choices.length > 1);
    if (questions.length) {
      await store.insert("quiz_questions", questions.map((q, i) => ({
        quiz_id: row.id, position: i + 1, text: q.text, choices: q.choices.map((text, c) => ({ id: String.fromCharCode(97 + c), text })),
        correct_choice_id: String.fromCharCode(97 + q.correct), explanation: q.explanation, passage_article_id: null, passage_block_id: null,
      })));
    }
  }
  for (const { item } of lessons) await updateOne(store, "content_batch_items", { id: item.id }, { state: "published", published_version_id: version.id });
}
