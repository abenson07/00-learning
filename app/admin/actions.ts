"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { endTest, startTest } from "@/lib/admin/ab";
import { addSkillLesson, tagLesson } from "@/lib/admin/course-extras";
import { lessonFromForm } from "@/lib/admin/editor";
import { setDefault } from "@/lib/admin/flags";
import { clearPersonFlag, setPersonFlag, setTiming } from "@/lib/admin/learners";
import { isList, removeRow, rowFrom, saveRow } from "@/lib/admin/lists";
import { moveClock, parseSetting } from "@/lib/admin/system";
import { setConfig } from "@/lib/config/server";
import type { ConfigKey } from "@/lib/config/registry";
import { createFromText, newCourse, retryBatch } from "@/lib/content/create";
import { articleContent, draftFromArticle, draftFromLesson, lessonContent, saveDraft } from "@/lib/content/drafts";
import { rollbackArticle } from "@/lib/content/publish";
import { addComment, approve, publishBatch, regenerate } from "@/lib/content/review";
import { cloneCommands } from "@/lib/courses/starter";
import { findOne, updateOne } from "@/lib/db/store";
import { markCurrent } from "@/lib/guides/check";
import { deliverCourse, generateCourse, quote } from "@/lib/ideas/flow";
import { moveIdea } from "@/lib/ideas/machine";
import { requireAdminViewer, type Signed } from "@/lib/server/context";
import { getAI } from "@/lib/services/ai";
import { getSpeech } from "@/lib/services/speech";

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const num = (form: FormData, key: string) => Number(text(form, key));

/** Every admin action goes through here: admins only, and a refusal shows on the page it came from. */
async function admin(form: FormData, work: (context: Signed) => Promise<string | void>) {
  const context = await requireAdminViewer();
  const back = text(form, "back");
  const page = back.startsWith("/admin") ? back : "/admin";
  let to: string;
  try {
    const next = await work(context);
    to = next ?? `${page}?saved=1`;
  } catch (error) {
    to = `${page}?error=${encodeURIComponent((error as Error).message)}`;
  }
  revalidatePath("/", "layout");
  redirect(to);
}

export async function createTextAction(form: FormData) {
  await admin(form, async ({ store, config, viewer, clock }) => {
    const batch = await createFromText(store, getAI(config), config, text(form, "text"), viewer.id, clock.now());
    return `/admin/review/${batch.id}`;
  });
}

export async function newCourseAction(form: FormData) {
  await admin(form, async ({ store, config, viewer, clock }) => {
    const batch = await newCourse(store, getAI(config), config, { levelId: text(form, "level"), appName: text(form, "app"), brief: text(form, "brief") }, viewer.id, clock.now());
    return `/admin/review/${batch.id}`;
  });
}

export async function retryAction(form: FormData) {
  await admin(form, async ({ store, config, clock }) => retryBatch(store, getAI(config), config, text(form, "batch"), clock.now()));
}

export async function editArticleAction(form: FormData) {
  await admin(form, async ({ store, viewer, clock }) => {
    const batch = await draftFromArticle(store, num(form, "article"), viewer.id, clock.now());
    return `/admin/review/${batch.id}`;
  });
}

export async function editLessonAction(form: FormData) {
  await admin(form, async ({ store, viewer, clock }) => {
    const batch = await draftFromLesson(store, text(form, "slug"), text(form, "lesson"), viewer.id, clock.now());
    return `/admin/review/${batch.id}`;
  });
}

export async function saveArticleAction(form: FormData) {
  await admin(form, async ({ store }) => {
    const item = await findOne(store, "content_batch_items", { id: text(form, "item") });
    const content = articleContent({ ...item?.draft_content, title: text(form, "title"), summary: text(form, "summary"), body: String(form.get("body") ?? "").replace(/\r\n/g, "\n"), category: text(form, "category") });
    await saveDraft(store, text(form, "item"), content, text(form, "seen"));
  });
}

export async function saveLessonAction(form: FormData) {
  await admin(form, async ({ store }) => {
    const item = (await findOne(store, "content_batch_items", { id: text(form, "item") }))!;
    const tools = (await store.find("products", { where: { kind: "coding_tool" } })).map((p) => p.slug);
    await saveDraft(store, item.id, lessonFromForm(form, lessonContent(item.draft_content), tools), text(form, "seen"));
  });
}

export async function commentAction(form: FormData) {
  await admin(form, async ({ store, clock }) => {
    const itemId = text(form, "item") || null;
    const scope = text(form, "scope") === "batch" ? "batch" : text(form, "block") ? "line" : "item";
    await addComment(store, text(form, "batch"), {
      scope, body: text(form, "body"), item_id: scope === "batch" ? null : itemId,
      block_id: text(form, "block") || null, quote: text(form, "quote").slice(0, 200) || null,
      audio_seconds: form.has("seconds") ? num(form, "seconds") : null, exceptions: form.getAll("except").map(String),
    }, clock.now());
  });
}

export async function regenerateAction(form: FormData) {
  await admin(form, async ({ store, config, viewer, clock }) => regenerate(store, getAI(config), config, text(form, "batch"), viewer.id, clock.now()));
}

export async function approveAction(form: FormData) {
  await admin(form, async ({ store }) => {
    const skipped = await approve(store, text(form, "batch"), text(form, "item") || undefined);
    if (skipped.length) throw new Error(`Approved the rest. Still being rewritten: ${skipped.join(", ")}.`);
  });
}

export async function publishAction(form: FormData) {
  await admin(form, async ({ store, clock }) => {
    const batchId = text(form, "batch");
    await publishBatch(store, getSpeech(), batchId, clock.now());
    const batch = (await findOne(store, "content_batches", { id: batchId }))!;
    if (batch.idea_project_id && batch.track_id) await deliverCourse(store, batch.idea_project_id, batch.track_id, clock.now());
  });
}

export async function rollbackAction(form: FormData) {
  await admin(form, async ({ store, clock }) => {
    await rollbackArticle(store, getSpeech(), num(form, "article"), text(form, "version"), clock.now());
  });
}

export async function startTestAction(form: FormData) {
  await admin(form, async ({ store, config, clock }) => {
    await startTest(store, config, num(form, "article"), text(form, "version"), clock.now());
  });
}

export async function endTestAction(form: FormData) {
  await admin(form, async ({ store, clock }) => endTest(store, getSpeech(), text(form, "test"), text(form, "winner") === "B" ? "B" : "A", clock.now()));
}

export async function courseAction(form: FormData) {
  await admin(form, async ({ store, clock }) => {
    const slug = text(form, "slug");
    const repo = text(form, "starter_repo_url");
    if (repo && !cloneCommands(repo)) throw new Error("The starter project must be a plain GitHub address, like https://github.com/owner/name.");
    const price = Math.round(num(form, "price") * 100);
    const days = text(form, "days") ? num(form, "days") : null;
    if (!Number.isInteger(price) || price < 0) throw new Error("Enter a price of zero or more.");
    if (days !== null && (!Number.isInteger(days) || days <= 0)) throw new Error("Access length is a number of days, or empty for lifetime.");
    if (!text(form, "title")) throw new Error("The course needs a name.");
    const track = (await findOne(store, "tracks", { slug }))!;
    const publish = form.get("is_published") === "on";
    if (publish && !track.published_version_id) throw new Error("Publish at least one lesson before publishing the course.");
    await updateOne(store, "tracks", { slug }, {
      title: text(form, "title"), summary: text(form, "summary"), app_name: text(form, "app_name"), level_id: text(form, "level") || null,
      price_cents: price, access_duration_days: days, ends_live: form.get("ends_live") === "on", starter_repo_url: repo || null,
      is_published: publish, updated_at: clock.now().toISOString(),
    });
  });
}

export async function markCurrentAction(form: FormData) {
  await admin(form, async ({ store, clock }) => markCurrent(store, text(form, "guide"), clock.now()));
}

export async function queueStatusAction(form: FormData) {
  await admin(form, async ({ store }) => {
    await updateOne(store, "content_queue_items", { id: text(form, "id") }, { status: text(form, "status") === "dismissed" ? "dismissed" : "resolved" });
  });
}

export async function bulkFlagAction(form: FormData) {
  await admin(form, async ({ store, viewer, clock }) => {
    const people = form.getAll("people").map(String);
    if (!people.length) throw new Error("Pick at least one person.");
    for (const userId of people) {
      await setPersonFlag(store, { userId, key: text(form, "key"), value: parseValue(text(form, "value")), adminId: viewer.id, now: clock.now(), expiresInDays: num(form, "days"), never: form.get("never") === "on" });
    }
  });
}

const parseValue = (raw: string) => (raw === "true" ? true : raw === "false" ? false : raw);

export async function clearFlagAction(form: FormData) {
  await admin(form, async ({ store }) => {
    await clearPersonFlag(store, text(form, "user"), text(form, "key"));
  });
}

export async function timingAction(form: FormData) {
  await admin(form, async ({ store, clock }) => setTiming(store, { userId: text(form, "user"), trackId: text(form, "track"), days: num(form, "days"), now: clock.now() }));
}

export async function defaultFlagAction(form: FormData) {
  await admin(form, async ({ store }) => setDefault(store, text(form, "key"), text(form, "value")));
}

export async function settingAction(form: FormData) {
  await admin(form, async ({ store }) => {
    const key = text(form, "key");
    await setConfig(store, key as ConfigKey, parseSetting(key, text(form, "value")) as never);
  });
}

export async function clockAction(form: FormData) {
  await admin(form, async ({ store, config, demo }) => moveClock(store, config, num(form, "days"), demo));
}

export async function listSaveAction(form: FormData) {
  await admin(form, async ({ store }) => {
    const name = text(form, "list");
    if (!isList(name)) throw new Error("No such list.");
    await saveRow(store, name, text(form, "id") || null, rowFrom(name, form));
  });
}

export async function listRemoveAction(form: FormData) {
  await admin(form, async ({ store }) => {
    const name = text(form, "list");
    if (!isList(name)) throw new Error("No such list.");
    await removeRow(store, name, text(form, "id"));
  });
}

export async function textAction(form: FormData) {
  await admin(form, async ({ store }) => {
    const key = text(form, "key");
    if (key !== "drafting" && key !== "reader_ai" && key !== "intake") throw new Error("No such text.");
    await store.upsert("admin_texts", [{ key, body: text(form, "body") }], ["key"]);
  });
}

export async function quoteAction(form: FormData) {
  await admin(form, async ({ store, clock }) => {
    await quote(store, text(form, "project"), Math.round(num(form, "price") * 100), num(form, "courses"), clock.now());
  });
}

export async function rerunAction(form: FormData) {
  await admin(form, async ({ store, config, clock }) => {
    const id = text(form, "project");
    await moveIdea(store, id, "rerun", clock.now(), { failure_reason: null });
    await generateCourse(store, getAI(config), config, id, clock.now());
  });
}

export async function tagLessonAction(form: FormData) {
  await admin(form, async ({ store, clock }) => tagLesson(store, text(form, "slug"), text(form, "lesson"), form.getAll("proficiency").map(String), clock.now()));
}

export async function skillLessonAction(form: FormData) {
  await admin(form, async ({ store }) => addSkillLesson(store, { trackId: text(form, "track"), proficiencyId: text(form, "skill"), after: num(form, "after"), title: text(form, "title"), body: text(form, "body") }));
}
