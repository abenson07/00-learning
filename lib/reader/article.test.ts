import { describe, expect, it } from "vitest";

import { personaId } from "@/supabase/seed/learners";
import { testContext } from "@/tests/context";
import { lessonSlugs } from "./access";
import { loadArticle, markRead } from "./article";

describe("reader article", () => {
  it("returns no body when locked, and reading is a button, not opening", async () => {
    const context = await testContext(personaId("midway"));
    const [plan] = await context.store.find("lesson_plan_versions", { where: { lesson_plan_slug: "movie-tracker" } });
    const earlier = new Set(plan.content.lessons.slice(0, 3).flatMap(lessonSlugs));
    const later = plan.content.lessons.slice(3).flatMap(lessonSlugs).find((s) => !earlier.has(s))!;
    context.flags.readAhead = false;
    const locked = await loadArticle(context, later);
    expect(locked.kind).toBe("locked");
    expect(locked).not.toHaveProperty("blocks");
    const open = await loadArticle(context, lessonSlugs(plan.content.lessons[0])[0]);
    if (open.kind !== "open") throw new Error("expected open");
    await markRead(context, open.id, open.versionId);
    expect(await loadArticle(context, open.slug)).toMatchObject({ read: true });
  });
});
