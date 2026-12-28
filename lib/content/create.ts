import { findOne, insertOne, updateOne, type Store } from "@/lib/db/store";
import type { Config } from "@/lib/config/registry";
import { runBatch } from "@/lib/content-gen/generate-batch";
import type { AIService } from "@/lib/services/ai/types";
import { newBatch } from "./drafts";

export async function createFromText(store: Store, ai: AIService, config: Config, text: string, adminId: string, now: Date) {
  if (!text.trim()) throw new Error("Write what you want first.");
  const batch = await newBatch(store, { topic_brief: text.trim(), source: "alex_text", created_by: adminId }, now);
  // On failure the batch stays, marked failed, with the text to retry.
  await runBatch(store, ai, config, batch.id, now).catch((error) => console.error("drafting failed", (error as Error).message));
  return batch;
}

export async function retryBatch(store: Store, ai: AIService, config: Config, batchId: string, now: Date) {
  const batch = await findOne(store, "content_batches", { id: batchId });
  if (batch?.status !== "failed") return;
  await store.remove("content_batch_items", { batch_id: batchId });
  await runBatch(store, ai, config, batchId, now, batch.source === "new_course").catch((error) => console.error("drafting failed", (error as Error).message));
}

export async function newCourse(store: Store, ai: AIService, config: Config, input: { levelId: string; appName: string; brief: string }, adminId: string, now: Date) {
  const level = await findOne(store, "levels", { id: input.levelId });
  const appName = input.appName.trim();
  if (!level || !appName || !input.brief.trim()) throw new Error("Pick a level and give the app a name and brief.");
  const base = appName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "course";
  const taken = new Set((await store.find("tracks")).map((t) => t.slug));
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  // Stays unpublished until Alex publishes it from course settings.
  const track = await insertOne(store, "tracks", { slug, title: appName, app_name: appName, level_id: level.id, is_published: false, description: input.brief.trim(), summary: input.brief.trim().slice(0, 140), created_at: now.toISOString() });
  const library = (await store.find("article")).map((a) => `${a.slug}: ${a.article_name}`).join("\n");
  const brief = `Course for the level "${level.name}". App: ${appName}.\n${input.brief.trim()}\n\n${level.generation_template}\n\nReuse these articles by their id where they fit:\n${library}`;
  const batch = await newBatch(store, { topic_brief: brief, source: "new_course", created_by: adminId, track_id: track.id, level_id: level.id }, now);
  await runBatch(store, ai, config, batch.id, now, true).catch(async () => updateOne(store, "content_batches", { id: batch.id }, { status: "failed" }));
  await dropUnknownArticles(store, batch.id);
  return batch;
}

/** A model can invent article ids; only real ones are kept. */
export async function dropUnknownArticles(store: Store, batchId: string) {
  const known = new Set((await store.find("article")).map((a) => a.slug));
  const items = await store.find("content_batch_items", { where: { batch_id: batchId, item_type: "lesson" } });
  for (const item of items) {
    const reading = (item.draft_content.foundational_reading ?? []) as { article_id: string }[];
    const kept = reading.filter((r) => known.has(r.article_id));
    if (kept.length !== reading.length) await updateOne(store, "content_batch_items", { id: item.id }, { draft_content: { ...item.draft_content, foundational_reading: kept } });
  }
}
