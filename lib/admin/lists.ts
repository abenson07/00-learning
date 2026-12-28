/** The small lists Alex edits. One description per list drives the screen and the checks. */
import { findOne, insertOne, updateOne, type Store } from "@/lib/db/store";
import type { TableName } from "@/lib/db/types";
import { isAllowedGuideUrl } from "@/lib/services/guidance";
import { videoSource } from "@/lib/videos/embed";

export type Field = { name: string; label: string; kind: "text" | "long" | "number" | "lines" | "bool" | "select"; options?: string[] };
type ListName = Extract<TableName, "levels" | "products" | "proficiencies" | "question_types" | "size_tiers" | "guides" | "video_slots">;
type ListDef = { title: string; fields: Field[]; inUse?: (store: Store, id: string) => Promise<boolean> };

const f = (name: string, label: string, kind: Field["kind"] = "text", options?: string[]): Field => ({ name, label, kind, options });
const anySetup = async (store: Store, id: string) =>
  (await store.find("learner_setup")).some((s) => [s.level_id, ...s.coding_tool_ids, ...s.platform_ids, ...s.learn_by_hand_proficiency_ids].includes(id));

export const LISTS: Record<ListName, ListDef> = {
  levels: {
    title: "Levels",
    fields: [f("name", "Name"), f("slug", "Short name"), f("position", "Order", "number"), f("description", "Description"), f("generation_template", "Course template", "long")],
    inUse: async (store, id) => (await store.find("tracks", { where: { level_id: id } })).length > 0 || anySetup(store, id),
  },
  products: {
    title: "Tools and platforms",
    fields: [f("name", "Name"), f("slug", "Short name"), f("kind", "Kind", "select", ["coding_tool", "platform"])],
    inUse: async (store, id) => (await store.find("article", { where: { product_id: id } })).length > 0 || anySetup(store, id),
  },
  proficiencies: {
    title: "Proficiencies and badges",
    fields: [f("name", "Name"), f("slug", "Short name"), f("description", "Description"), f("learnable_by_hand", "Can be learned by hand", "bool"), f("badge_name", "Badge name"), f("badge_image_path", "Badge image address"), f("badge_description", "Badge description")],
    inUse: async (store, id) => (await store.find("user_proficiencies", { where: { proficiency_id: id } })).length > 0 || (await store.find("skill_lessons", { where: { proficiency_id: id } })).length > 0 || anySetup(store, id),
  },
  question_types: { title: "Question types", fields: [f("name", "Name"), f("position", "Order", "number")] },
  size_tiers: {
    title: "Idea size tiers",
    fields: [f("name", "Name"), f("covers", "What it covers", "long"), f("course_count", "Courses", "number"), f("price_cents", "Price in cents", "number"), f("position", "Order", "number"), f("is_custom", "Priced by quote", "bool")],
    inUse: async (store, id) => (await store.find("idea_projects", { where: { tier_id: id } })).length > 0,
  },
  guides: { title: "Guides to watch", fields: [f("name", "Name"), f("service", "Service"), f("watched_urls", "Pages (one per line)", "lines"), f("screenshots", "Screenshots (one per line)", "lines")] },
  video_slots: { title: "Video slots", fields: [f("title", "Title"), f("placement", "Where", "select", ["dashboard", "lesson"]), f("lesson_id", "Lesson id"), f("video_url", "Video address")] },
};

export const isList = (name: string): name is ListName => Object.hasOwn(LISTS, name);

export function rowFrom(name: ListName, form: FormData) {
  const row: Record<string, unknown> = {};
  for (const field of LISTS[name].fields) {
    const raw = String(form.get(field.name) ?? "").trim();
    if (field.kind === "number") {
      const n = Number(raw || 0);
      if (!Number.isInteger(n) || n < 0) throw new Error(`${field.label} must be a whole number.`);
      row[field.name] = n;
    } else if (field.kind === "bool") row[field.name] = form.get(field.name) === "on";
    else if (field.kind === "lines") row[field.name] = raw.split("\n").map((l) => l.trim()).filter(Boolean);
    else if (field.kind === "select") {
      if (!field.options!.includes(raw)) throw new Error(`Pick a ${field.label.toLowerCase()}.`);
      row[field.name] = raw;
    } else row[field.name] = raw || (["badge_name", "badge_image_path", "badge_description", "lesson_id", "video_url"].includes(field.name) ? null : "");
  }
  if (!String(row.name ?? row.title ?? "")) throw new Error("It needs a name.");
  if (name === "guides" && !(row.watched_urls as string[]).every(isAllowedGuideUrl)) throw new Error("Guide pages must be public https addresses.");
  if (name === "video_slots" && row.video_url && !videoSource(row.video_url as string)) throw new Error("Use a YouTube, Vimeo or direct video address.");
  return row;
}

export async function saveRow(store: Store, name: ListName, id: string | null, row: Record<string, unknown>) {
  if (id) return updateOne(store, name, { id }, row);
  return insertOne(store, name, row);
}

export async function removeRow(store: Store, name: ListName, id: string) {
  if (await LISTS[name].inUse?.(store, id)) throw new Error("It's in use, so it can't be deleted.");
  if (!(await findOne(store, name, { id }))) return;
  await store.remove(name, { id });
}
