import { describe, expect, it } from "vitest";

import { personaId } from "@/supabase/seed/learners";
import { testContext } from "@/tests/context";
import { setStepDone } from "./step-progress";

describe("step ticks", () => {
  it("refuses a locked lesson and unlocks nothing", async () => {
    const context = await testContext(personaId("midway"));
    await expect(setStepDone(context, "movie-tracker", "lesson-05", "lesson-05-s1", true)).rejects.toThrow();
    await setStepDone(context, "movie-tracker", "lesson-03", "lesson-03-s1", true);
    expect(await context.store.find("lesson_completions", { where: { user_id: context.viewer.id } })).toHaveLength(2);
  });
});
