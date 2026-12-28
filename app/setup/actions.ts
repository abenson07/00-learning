"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { safeReturnPath } from "@/lib/auth/routes";
import { saveSetup, setupFromForm } from "@/lib/setup";
import { requireViewer } from "@/lib/server/context";

export async function saveSetupAction(form: FormData) {
  const { store, viewer, clock } = await requireViewer("/setup");
  const back = safeReturnPath(form.get("back"), "/");
  let to = back;
  try {
    await saveSetup(store, viewer.id, setupFromForm(form), clock.now());
    const name = String(form.get("displayName") ?? "").trim();
    if (name) await store.update("profiles", { id: viewer.id }, { display_name: name.slice(0, 80) });
    if (back === "/settings") to = "/settings?saved=1";
  } catch (error) {
    to = `${back === "/settings" ? "/settings" : "/setup"}?error=${encodeURIComponent((error as Error).message)}`;
  }
  revalidatePath("/", "layout");
  redirect(to);
}
