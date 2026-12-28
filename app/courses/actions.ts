"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { purchaseCourses } from "@/lib/access/purchase";
import { startCourse } from "@/lib/access/start";
import { safeReturnPath } from "@/lib/auth/routes";
import { requireViewer } from "@/lib/server/context";

const failed = (path: string, error: unknown) =>
  `${path}${path.includes("?") ? "&" : "?"}error=${encodeURIComponent(error instanceof Error ? error.message : "Something went wrong.")}`;

export async function startCourseAction(formData: FormData) {
  const { store, clock, viewer } = await requireViewer("/courses");
  const back = safeReturnPath(formData.get("back"), "/courses");
  let to = back;
  try {
    await startCourse(store, viewer.id, String(formData.get("trackId")), clock.now());
  } catch (error) {
    to = failed(back, error);
  }
  revalidatePath("/", "layout");
  redirect(to);
}

export async function buyAction(formData: FormData) {
  const { store, clock, viewer, config, flags } = await requireViewer("/checkout");
  const trackIds = formData.getAll("trackId").map(String);
  let to: string;
  try {
    const purchase = await purchaseCourses(store, {
      userId: viewer.id, trackIds, idempotencyKey: String(formData.get("key")), now: clock.now(),
      discountPercent: config.bundleDiscountPercent, allowBundle: flags.multiCourseBundle === true,
    });
    to = `/checkout?receipt=${purchase.id}`;
  } catch (error) {
    to = failed("/checkout", error);
  }
  revalidatePath("/", "layout");
  redirect(to);
}
