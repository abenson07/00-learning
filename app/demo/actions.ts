"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { clockFor } from "@/lib/clock";
import { getConfig } from "@/lib/config/server";
import { findOne } from "@/lib/db/store";
import { DEMO_COOKIE, isDemoMode } from "@/lib/demo/mode";
import { SCENARIOS } from "@/lib/scenarios";
import { getStore } from "@/lib/server/context";

export async function switchDemoUser(formData: FormData) {
  if (!isDemoMode()) return;
  const id = String(formData.get("userId") ?? "");
  const jar = await cookies();
  if (!id) {
    jar.delete(DEMO_COOKIE);
  } else {
    if (!(await findOne(await getStore(), "profiles", { id }))) return;
    jar.set(DEMO_COOKIE, id, { httpOnly: true, sameSite: "lax", path: "/" });
  }
  revalidatePath("/", "layout");
  redirect("/");
}

export async function resetDemoData() {
  if (!isDemoMode()) return;
  (globalThis as { __demoStore?: unknown }).__demoStore = undefined;
  revalidatePath("/", "layout");
  redirect("/");
}

/** Puts the fake data into a situation worth looking at. */
export async function runDemoScenario(formData: FormData) {
  if (!isDemoMode()) return;
  const name = String(formData.get("name") ?? "");
  if (!Object.hasOwn(SCENARIOS, name)) return;
  const store = await getStore();
  await SCENARIOS[name](store, clockFor((await getConfig(store)).simulatedClockOffsetMs).now());
  revalidatePath("/", "layout");
  redirect("/");
}
