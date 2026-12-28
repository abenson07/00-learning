/** Draft articles and lessons on a batch, before anything is live. */
import { findOne, insertOne, updateOne, type Store } from "@/lib/db/store";
import type { Row } from "@/lib/db/types";
import type { CurriculumLesson } from "@/lib/curriculum/lesson-plan-data";
import { moveContent } from "./lifecycle";

export type ArticleContent = { title: string; summary: string; body: string; category: string };
export type LessonDraft = CurriculumLesson & { quiz?: { text: string; choices: string[]; correct: number; explanation: string }[] };

export function articleContent(draft: Record<string, unknown>): ArticleContent {
  const text = (...keys: string[]) => keys.map((k) => draft[k]).find((v): v is string => typeof v === "string") ?? "";
  return { title: text("title"), summary: text("summary", "description"), body: text("body", "body_md", "content"), category: text("category") || "FOUND" };
}

/** Fills in the parts a model may leave out, so the editor and reader never trip on them. */
export function lessonContent(draft: Record<string, unknown>): LessonDraft {
  const d = draft as Partial<LessonDraft>;
  return {
    ...d,
    id: d.id ?? "lesson-01", number: d.number ?? 1, phase: d.phase ?? "", title: d.title ?? "", subtitle: d.subtitle ?? "", estimated_time: d.estimated_time ?? "",
    goal: d.goal ?? "", foundational_reading: d.foundational_reading ?? [], completion_note: d.completion_note ?? "",
    steps: (d.steps ?? []).map((s, i) => ({ ...s, number: i + 1, id: s.id ?? `step-${i + 1}`, commands: s.commands ?? [], inline_articles: s.inline_articles ?? [], concept: s.concept ?? null })),
    acceptance_criteria: (d.acceptance_criteria ?? []).map((c, i) => (typeof c === "string" ? { id: `c${i + 1}`, text: c, kind: "check" as const } : c)),
  };
}

export class StaleDraft extends Error {}

/** Saves a draft. `seen` is what the editor started from, so two tabs can't silently overwrite each other. */
export async function saveDraft(store: Store, itemId: string, content: object, seen: string) {
  const item = await findOne(store, "content_batch_items", { id: itemId });
  if (!item) throw new Error("No such draft.");
  const batch = await findOne(store, "content_batches", { id: item.batch_id });
  if (batch?.source === "idea") throw new Error("A learner's course is changed with notes, not by hand.");
  if (fingerprint(item.draft_content) !== seen) throw new StaleDraft("Someone saved this since you opened it. Reload before saving.");
  return updateOne(store, "content_batch_items", { id: itemId }, {
    draft_content: content as Record<string, unknown>, previous_content: item.draft_content,
    state: moveContent(item.state, "edit"), review_status: "pending",
  });
}

export function fingerprint(content: unknown): string {
  const text = JSON.stringify(content);
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return `${text.length}.${h >>> 0}`;
}

export async function newBatch(store: Store, fields: Partial<Row<"content_batches">> & { topic_brief: string }, now: Date) {
  return insertOne(store, "content_batches", { status: "pending", round: 1, created_at: now.toISOString(), ...fields });
}

/** Editing something live opens a draft copy; the live version is untouched. */
export async function draftFromArticle(store: Store, articleId: number, adminId: string, now: Date) {
  const article = await findOne(store, "article", { id: articleId });
  const version = article?.current_version_id ? await findOne(store, "article_versions", { id: article.current_version_id }) : null;
  if (!article || !version) throw new Error("No such article.");
  const batch = await newBatch(store, { topic_brief: `Edit: ${version.title}`, source: "edit", created_by: adminId, status: "ready_for_review" }, now);
  await store.insert("content_batch_items", [{
    batch_id: batch.id, item_type: "article", position: 1, state: "draft", review_status: "pending", target: { articleId },
    draft_content: { title: version.title, summary: version.summary, body: version.body_md, category: article.article_category ?? "" }, created_at: now.toISOString(),
  }]);
  return batch;
}

export async function draftFromLesson(store: Store, slug: string, lessonId: string, adminId: string, now: Date) {
  const track = await findOne(store, "tracks", { slug });
  const version = track?.published_version_id ? await findOne(store, "lesson_plan_versions", { id: track.published_version_id }) : null;
  const lesson = version?.content.lessons.find((l) => l.id === lessonId);
  if (!track || !version || !lesson) throw new Error("No such lesson.");
  const quiz = await findOne(store, "quizzes", { lesson_plan_version_id: version.id, lesson_id: lessonId });
  const questions = quiz ? await store.find("quiz_questions", { where: { quiz_id: quiz.id }, orderBy: "position" }) : [];
  const batch = await newBatch(store, { topic_brief: `Edit: ${track.title}, ${lesson.title}`, source: "edit", created_by: adminId, status: "ready_for_review", track_id: track.id }, now);
  await store.insert("content_batch_items", [{
    batch_id: batch.id, item_type: "lesson", position: 1, state: "draft", review_status: "pending", target: { slug, lessonId },
    draft_content: {
      ...lesson,
      quiz: questions.map((q) => ({ text: q.text, choices: q.choices.map((c) => c.text), correct: Math.max(0, q.choices.findIndex((c) => c.id === q.correct_choice_id)), explanation: q.explanation })),
    },
    created_at: now.toISOString(),
  }]);
  return batch;
}
