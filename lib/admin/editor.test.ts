import { describe, expect, it } from "vitest";

import { lessonContent } from "@/lib/content/drafts";
import { lessonFromForm } from "./editor";

const form = (values: Record<string, string>) => Object.entries(values).reduce((f, [k, v]) => (f.set(k, v), f), new FormData());

describe("lesson editor", () => {
  const previous = lessonContent({ title: "Old", phase: "1", steps: [{ title: "A", concept: { title: "c", body: "b" } }, { title: "B" }] });
  it("reorders, removes and keeps what the form doesn't show", () => {
    const next = lessonFromForm(form({ title: "New", steps: "3", "step.0.title": "A", "step.0.order": "2", "step.1.title": "B", "step.1.order": "1", "step.2.title": "", "step.1.dir.cursor": "Use Cursor" }), previous, ["cursor"]);
    expect(next.steps.map((s) => [s.title, s.number])).toEqual([["B", 1], ["A", 2]]);
    expect(next.steps[1].concept?.title).toBe("c");
    expect(next.steps[0].tool_directions).toEqual({ cursor: "Use Cursor" });
    expect(next.phase).toBe("1");
  });
  it("refuses a question with no right answer", () => {
    expect(() => lessonFromForm(form({ questions: "1", "question.0.text": "q", "question.0.choices": "a\nb", "question.0.correct": "3" }), previous, [])).toThrow("right answer");
  });
});
