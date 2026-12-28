"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";

import { approveBrief, buyNextCourse, chooseTier, describeIdea, generateCourse, intakeMessage, payForIdea } from "@/lib/ideas/flow";
import { requireViewer, type Signed } from "@/lib/server/context";
import { getAI } from "@/lib/services/ai";

const text = (form: FormData, key: string) => String(form.get(key) ?? "");

/** Runs one step, shows a refusal on the page it came from. */
async function step(work: (context: Signed) => Promise<string>, back: string) {
  const context = await requireViewer("/ideas");
  if (context.flags.ideaToPlan !== true) redirect("/");
  let to: string;
  try {
    to = await work(context);
  } catch (error) {
    to = `${back}?error=${encodeURIComponent((error as Error).message)}`;
  }
  revalidatePath("/", "layout");
  redirect(to);
}

export async function describeAction(form: FormData) {
  await step(async ({ store, config, viewer, clock }) => {
    const project = await describeIdea(store, getAI(config), config, { userId: viewer.id, levelId: text(form, "level") || null, description: text(form, "description") }, clock.now());
    return `/ideas/${project.id}`;
  }, "/ideas");
}

export async function tierAction(form: FormData) {
  const id = text(form, "id");
  await step(async ({ store, viewer, clock }) => {
    await chooseTier(store, viewer.id, id, text(form, "tier"), clock.now());
    return `/ideas/${id}`;
  }, `/ideas/${id}`);
}

export async function payAction(form: FormData) {
  const id = text(form, "id");
  await step(async ({ store, config, viewer, clock }) => {
    const offering = text(form, "offering") === "guided" ? "guided" : "generation";
    await payForIdea(store, config, viewer.id, id, { offering, guidedMode: text(form, "mode") === "cohort" ? "cohort" : "one_on_one", shared: form.get("shared") === "on", allCourses: text(form, "courses") === "all" }, clock.now());
    return `/ideas/${id}`;
  }, `/ideas/${id}`);
}

export async function intakeAction(form: FormData) {
  const id = text(form, "id");
  await step(async ({ store, config, viewer, clock }) => {
    await intakeMessage(store, getAI(config), config, viewer.id, id, text(form, "message"), clock.now());
    return `/ideas/${id}`;
  }, `/ideas/${id}`);
}

export async function approveBriefAction(form: FormData) {
  const id = text(form, "id");
  await step(async ({ store, config, viewer, clock }) => {
    await approveBrief(store, viewer.id, id, text(form, "brief"), clock.now());
    after(() => generateCourse(store, getAI(config), config, id, clock.now()));
    return `/ideas/${id}`;
  }, `/ideas/${id}`);
}

export async function buyNextAction(form: FormData) {
  const id = text(form, "id");
  await step(async ({ store, config, viewer, clock }) => {
    await buyNextCourse(store, viewer.id, id, Number(text(form, "position")), clock.now());
    after(() => generateCourse(store, getAI(config), config, id, clock.now()));
    return `/ideas/${id}`;
  }, `/ideas/${id}`);
}
