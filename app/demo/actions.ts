"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { findOne } from "@/lib/db/store";
import { DEMO_COOKIE, isDemoMode } from "@/lib/demo/mode";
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
