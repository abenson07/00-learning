import type { Store } from "@/lib/db/store";

/** Adds the lesson's proficiencies the person doesn't have yet. */
export async function grantProficiencies(store: Store, userId: string, lessonId: string, slugs: string[], now: Date) {
  if (slugs.length === 0) return;
  const [all, held] = await Promise.all([store.find("proficiencies", { where: { slug: slugs } }), store.find("user_proficiencies", { where: { user_id: userId } })]);
  const missing = all.filter((p) => !held.some((h) => h.proficiency_id === p.id));
  if (missing.length) await store.insert("user_proficiencies", missing.map((p) => ({ user_id: userId, proficiency_id: p.id, lesson_id: lessonId, earned_at: now.toISOString() })));
}

/** A read-first article is an optional refresher once everything it teaches is held. */
export const isRefresher = (articleSlugs: string[], held: Set<string>) => articleSlugs.length > 0 && articleSlugs.every((s) => held.has(s));
