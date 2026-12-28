"use server";

import { revalidatePath } from "next/cache";

import { loadArticle, markRead } from "@/lib/reader/article";
import { requireViewer } from "@/lib/server/context";

export async function markReadAction(form: FormData) {
  const context = await requireViewer();
  const article = await loadArticle(context, String(form.get("slug")));
  if (article.kind !== "open") return;
  await markRead(context, article.id, article.versionId);
  revalidatePath("/", "layout");
}
