import { describe, expect, it } from "vitest";

import { personaId } from "@/supabase/seed/learners";
import { testContext } from "@/tests/context";
import { loadLesson } from "./load-lesson";

describe("lesson loader", () => {
  it("gives no steps for a locked lesson and a notice when lapsed", async () => {
    const midway = await testContext(personaId("midway"));
    const locked = await loadLesson(midway, "movie-tracker", "lesson-05");
    expect(locked.kind).toBe("locked");
    expect(JSON.stringify(locked.kind === "locked" && locked.outline)).not.toContain("acceptance");
    expect((await loadLesson(await testContext(personaId("lapsed")), "movie-tracker", "lesson-01")).kind).toBe("no-access");
  });
});
