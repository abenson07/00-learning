import type { Row } from "@/lib/db/types";
import { STAND_IN, uid } from "../ids";

export const levels: Row<"levels">[] = [
  { id: uid("level-1"), slug: "vibe-coding-done-right", name: "Vibe coding done right", position: 1, description: "Guide the agent with the right terms, basic fundamentals, test, be efficient", generation_template: `${STAND_IN}: generation template for level 1.` },
  { id: uid("level-2"), slug: "design-engineer", name: "Design engineer", position: 2, description: "Design engineer or design technologist", generation_template: `${STAND_IN}: generation template for level 2.` },
];

const product = (slug: string, name: string, kind: "coding_tool" | "platform"): Row<"products"> => ({ id: uid(`product-${slug}`), slug, name, kind });
export const products = [
  product("claude-code", "Claude Code", "coding_tool"),
  product("cursor", "Cursor", "coding_tool"),
  product("codex", "Codex", "coding_tool"),
  product("supabase", "Supabase", "platform"),
  product("vercel", "Vercel", "platform"),
  product("firebase", "Firebase", "platform"),
];

/** The 13 starter badges. */
const BADGES = [
  "Up and Running", "Pages That Connect", "Done Means Done", "Works on Every Screen", "Data Drives the Page", "State of Mind",
  "Agent Rules", "Say It Precisely", "The Loop", "Real Database", "Keys Kept Safe", "Full Control of Data", "First Pull Request",
];
export const slugify = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const proficiencies: Row<"proficiencies">[] = BADGES.map((name) => ({
  id: uid(`prof-${slugify(name)}`),
  slug: slugify(name),
  name,
  description: `${STAND_IN}: what ${name} means.`,
  learnable_by_hand: name === "First Pull Request",
  badge_name: name,
  badge_image_path: null,
  badge_description: `${STAND_IN}: badge for ${name}.`,
}));

export const questionTypes: Row<"question_types">[] = ["What does this mean", "How do I do it", "Why is it this way", "Something went wrong"].map(
  (name, i) => ({ id: uid(`qt-${i}`), name: `${STAND_IN}: ${name}`, position: i }),
);

export const sizeTiers: Row<"size_tiers">[] = [
  { id: uid("tier-small"), name: `${STAND_IN}: Small app`, covers: `${STAND_IN}: a few screens and one kind of data.`, course_count: 1, price_cents: 0, position: 1, is_custom: false },
  { id: uid("tier-medium"), name: `${STAND_IN}: Bigger app`, covers: `${STAND_IN}: sign-in, several kinds of data and roles.`, course_count: 3, price_cents: 0, position: 2, is_custom: false },
  { id: uid("tier-custom"), name: "Custom", covers: `${STAND_IN}: anything larger. Alex sets the price.`, course_count: 1, price_cents: 0, position: 3, is_custom: true },
];

export const adminTexts: Row<"admin_texts">[] = [
  { key: "drafting", body: `${STAND_IN}: drafting instructions. Alex writes the voice.` },
  { key: "reader_ai", body: "Answer only from the article provided. If it does not cover the question, say so in one or two sentences and do not answer from general knowledge." },
  { key: "intake", body: `${STAND_IN}: ask about the idea until you can write a short brief, then propose it.` },
];

export const videoSlots: Row<"video_slots">[] = [
  { id: uid("video-dash"), title: "Welcome", placement: "dashboard", lesson_id: null, video_url: null },
  { id: uid("video-l1"), title: "Lesson 1 intro", placement: "lesson", lesson_id: "lesson-01", video_url: null },
];

export const GUIDE_URL = "https://supabase.com/docs/guides/getting-started";
export const GUIDE_TEXT = "Create a new project. Choose an organization. Name the project and set a database password. Click Create new project.";
