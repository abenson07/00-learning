/** A learner's idea from description to course: size, pay, chat, generate, review. */
import { findOne, insertOne, updateOne, type Store } from "@/lib/db/store";
import type { Config } from "@/lib/config/registry";
import type { Row } from "@/lib/db/types";
import { runBatch } from "@/lib/content-gen/generate-batch";
import { dropUnknownArticles } from "@/lib/content/create";
import { newBatch } from "@/lib/content/drafts";
import type { AIService } from "@/lib/services/ai/types";
import { recordUsage } from "@/lib/services/ai/usage";
import { sendEmail } from "@/lib/services/email";
import { getPayment } from "@/lib/services/payment";
import { moveIdea } from "./machine";

export const SIZINGS_PER_DAY = 10;

export async function ownProject(store: Store, userId: string, projectId: string) {
  const project = await findOne(store, "idea_projects", { id: projectId, user_id: userId });
  if (!project) throw new Error("No such idea.");
  return project;
}

export async function describeIdea(store: Store, ai: AIService, config: Config, input: { userId: string; levelId: string | null; description: string }, now: Date) {
  const description = input.description.trim().slice(0, 4000);
  if (!description) throw new Error("Describe your idea first.");
  const today = (await store.find("ai_usage_events", { where: { user_id: input.userId, purpose: "sizing" } })).filter((e) => e.at.slice(0, 10) === now.toISOString().slice(0, 10));
  if (today.length >= SIZINGS_PER_DAY) throw new Error(`You can size ${SIZINGS_PER_DAY} ideas a day. Try again tomorrow.`);
  const tiers = await store.find("size_tiers", { orderBy: "position" });
  const reply = await ai.sizeIdea({ description, tiers });
  await recordUsage(store, config, reply, { userId: input.userId, purpose: "sizing", now });
  // An unknown size is left for the learner to pick.
  const tier = tiers.find((t) => t.name === reply.output.tier) ?? null;
  return insertOne(store, "idea_projects", { user_id: input.userId, level_id: input.levelId, description, suggested_tier_id: tier?.id ?? null, created_at: now.toISOString(), updated_at: now.toISOString() });
}

export async function chooseTier(store: Store, userId: string, projectId: string, tierId: string, now: Date) {
  await ownProject(store, userId, projectId);
  const tier = await findOne(store, "size_tiers", { id: tierId });
  if (!tier) throw new Error("Pick a size.");
  return moveIdea(store, projectId, tier.is_custom ? "needsQuote" : "sized", now, { tier_id: tier.id });
}

export async function quote(store: Store, projectId: string, priceCents: number, courses: number, now: Date) {
  if (!Number.isInteger(priceCents) || priceCents < 0 || !Number.isInteger(courses) || courses < 1) throw new Error("Enter a price and a number of courses.");
  return moveIdea(store, projectId, "quoted", now, { quoted_price_cents: priceCents, quoted_course_count: courses });
}

export type Choice = { offering: "generation" | "guided"; guidedMode: "one_on_one" | "cohort" | null; shared: boolean; allCourses: boolean };

/** Shared first, then the several-courses discount. Both on the full price. */
export function ideaPrice(tier: Pick<Row<"size_tiers">, "price_cents" | "course_count">, project: Pick<Row<"idea_projects">, "quoted_price_cents" | "quoted_course_count">, choice: Pick<Choice, "shared" | "allCourses">, config: Config) {
  const count = project.quoted_course_count ?? tier.course_count;
  const full = project.quoted_price_cents ?? tier.price_cents;
  let price = choice.allCourses ? full : full / count;
  if (choice.shared) price *= 1 - config.sharedDiscountPercent / 100;
  if (choice.allCourses && count > 1) price *= 1 - config.bundleDiscountPercent / 100;
  return { total: Math.round(price), count };
}

export async function payForIdea(store: Store, config: Config, userId: string, projectId: string, choice: Choice, now: Date) {
  const project = await ownProject(store, userId, projectId);
  if (project.state !== "awaiting_payment") throw new Error("This idea isn't waiting for payment.");
  const tier = (await findOne(store, "size_tiers", { id: project.tier_id! }))!;
  const { total, count } = ideaPrice(tier, project, choice, config);
  const { receiptId } = await getPayment().checkout({ totalCents: total, idempotencyKey: projectId });
  await store.insert("purchases", [{ user_id: userId, items: [`idea:${projectId}`], price_cents: total, discount_percent: 0, offering: choice.offering, receipt_id: receiptId, idempotency_key: projectId, created_at: now.toISOString() }]);
  await store.upsert("idea_courses", Array.from({ length: count }, (_, i) => ({ project_id: projectId, position: i + 1, track_id: null, bought: i === 0 || choice.allCourses })), ["project_id", "position"]);
  const flag = (key: string) => ({ user_id: userId, key, value: true, source: "purchase" as const, expires_at: null, set_at: now.toISOString() });
  await store.upsert("user_flags", [flag(`idea:${projectId}`), ...(choice.shared ? [] : [flag(`exclusive:${projectId}`)])], ["user_id", "key"]);
  if (choice.offering === "guided" && config.guidedRequestEmail) {
    await sendEmail(store, { to: config.guidedRequestEmail, subject: `Guided request (${choice.guidedMode === "cohort" ? "cohort" : "one-on-one"})`, body: project.description }, now);
  }
  return moveIdea(store, projectId, "paid", now, { offering: choice.offering, guided_mode: choice.offering === "guided" ? choice.guidedMode : null, shared: choice.shared });
}

/** One turn of the planning chat. At the budget, the brief is written from what there is. */
export async function intakeMessage(store: Store, ai: AIService, config: Config, userId: string, projectId: string, content: string, now: Date) {
  const project = await ownProject(store, userId, projectId);
  if (project.state !== "intake") throw new Error("The planning chat is closed.");
  const text = content.trim().slice(0, 2000);
  if (!text) throw new Error("Write a message first.");
  const history = await store.find("idea_messages", { where: { project_id: projectId }, orderBy: "created_at" });
  await store.insert("idea_messages", [{ project_id: projectId, role: "user", content: text, tokens: Math.ceil(text.length / 4), created_at: now.toISOString() }]);
  const over = project.intake_cost_microusd >= config.ideaIntakeBudgetUsd * 1e6;
  const turns = [...history.map((m) => ({ role: m.role, content: m.content })), { role: "user" as const, content: text }];
  const instructions = (await findOne(store, "admin_texts", { key: "intake" }))?.body ?? "";
  let reply = "Here's the brief from what we have. Change anything, then approve it.";
  let brief: string | null = [project.description, ...turns.filter((t) => t.role === "user").map((t) => t.content)].join("\n");
  let cost = 0;
  if (!over) {
    const result = await ai.intakeTurn({ instructions: `${instructions}\n\nThe idea: ${project.description}`, turns });
    const row = await recordUsage(store, config, result, { userId, purpose: "intake", projectId, now });
    cost = row.cost_microusd ?? 0;
    reply = result.output.reply;
    brief = result.output.done ? result.output.brief : null;
  }
  await store.insert("idea_messages", [{ project_id: projectId, role: "assistant", content: reply, tokens: Math.ceil(reply.length / 4), created_at: new Date(now.getTime() + 1).toISOString() }]);
  await updateOne(store, "idea_projects", { id: projectId }, { intake_cost_microusd: project.intake_cost_microusd + cost, ...(brief ? { brief } : {}), updated_at: now.toISOString() });
}

export async function approveBrief(store: Store, userId: string, projectId: string, brief: string, now: Date) {
  await ownProject(store, userId, projectId);
  if (!brief.trim()) throw new Error("The brief is empty.");
  return moveIdea(store, projectId, "briefApproved", now, { brief: brief.trim().slice(0, 6000), failure_reason: null });
}

/** Builds the next course as one batch for review. Running it again makes nothing new. */
export async function generateCourse(store: Store, ai: AIService, config: Config, projectId: string, now: Date) {
  const project = await findOne(store, "idea_projects", { id: projectId });
  if (!project || project.state !== "generating") return;
  const courses = await store.find("idea_courses", { where: { project_id: projectId }, orderBy: "position" });
  const course = courses.find((c) => c.bought && !c.track_id) ?? courses.find((c) => c.bought);
  const position = course?.position ?? 1;
  const name = project.description.split(/[.\n]/)[0].slice(0, 50);
  const slug = `idea-${projectId.slice(0, 8)}-${position}`;
  const track =
    (await findOne(store, "tracks", { slug })) ??
    (await insertOne(store, "tracks", { slug, title: name, app_name: name, kind: "generated", owner_user_id: project.user_id, shared: project.shared, level_id: project.level_id, is_published: false, description: project.brief ?? project.description, summary: name, created_at: now.toISOString() }));
  await store.upsert("idea_courses", [{ project_id: projectId, position, track_id: track.id, bought: true }], ["project_id", "position"]);
  if ((await store.find("content_batches", { where: { idea_project_id: projectId, track_id: track.id, status: ["ready_for_review", "approved", "published"] } })).length) {
    return moveIdea(store, projectId, "generated", now);
  }
  const [level, setup, articles, products] = await Promise.all([
    project.level_id ? findOne(store, "levels", { id: project.level_id }) : null,
    findOne(store, "learner_setup", { user_id: project.user_id }),
    store.find("article"),
    store.find("products"),
  ]);
  const uses = [...(setup?.coding_tool_ids ?? []), ...(setup?.platform_ids ?? [])].map((id) => products.find((p) => p.id === id)?.name).join(", ");
  const brief = `Course ${position} of ${courses.length || 1}.\n${project.brief ?? project.description}\n\n${level?.generation_template ?? ""}\nThe learner uses: ${uses || "not said"}.\nReuse these articles by id:\n${articles.map((a) => `${a.slug}: ${a.article_name}`).join("\n")}`;
  const batch = await newBatch(store, { topic_brief: brief, source: "idea", created_by: null, track_id: track.id, level_id: project.level_id, idea_project_id: projectId }, now);
  try {
    await runBatch(store, ai, config, batch.id, now, true);
    await dropUnknownArticles(store, batch.id);
    await moveIdea(store, projectId, "generated", now);
  } catch (error) {
    await moveIdea(store, projectId, "generationFailed", now, { failure_reason: (error as Error).message.slice(0, 500) });
  }
}

/** After the batch is published: the owner gets the course, unstarted, later ones queued. */
export async function deliverCourse(store: Store, projectId: string, trackId: string, now: Date) {
  const project = (await findOne(store, "idea_projects", { id: projectId }))!;
  const track = (await findOne(store, "tracks", { id: trackId }))!;
  const course = (await findOne(store, "idea_courses", { project_id: projectId, track_id: trackId }))!;
  await updateOne(store, "tracks", { id: trackId }, { is_published: true });
  const earlier = course.position > 1 ? await store.find("track_enrollments", { where: { user_id: project.user_id, sequence_group: projectId, sequence_position: course.position - 1 } }) : [];
  const waiting = course.position > 1 && !earlier.some((e) => e.completed_at);
  await store.upsert("track_enrollments", [{ user_id: project.user_id, track_id: trackId, status: waiting ? "queued" : "unstarted", source: "purchase", sequence_group: projectId, sequence_position: course.position, started_at: null, expires_at: null }], ["user_id", "track_id"]);
  await store.upsert("user_flags", [{ user_id: project.user_id, key: `course:${track.slug}`, value: true, source: "purchase", expires_at: null, set_at: now.toISOString() }], ["user_id", "key"]);
  if (project.state === "in_review") await moveIdea(store, projectId, "publish", now);
}

export async function buyNextCourse(store: Store, userId: string, projectId: string, position: number, now: Date) {
  const project = await ownProject(store, userId, projectId);
  const course = await findOne(store, "idea_courses", { project_id: projectId, position });
  if (!course || course.bought) throw new Error("There's nothing to buy there.");
  await updateOne(store, "idea_courses", { project_id: projectId, position }, { bought: true });
  if (project.state === "ready") await updateOne(store, "idea_projects", { id: projectId }, { state: "generating", updated_at: now.toISOString() });
}

/** Courses made for someone who chose not to share never show up as candidates. */
export async function sharedCandidates(store: Store) {
  return store.find("tracks", { where: { kind: "generated", shared: true, is_published: true } });
}
