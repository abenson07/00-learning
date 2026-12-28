/** Fixed, repeatable answers. Nothing leaves the machine and nothing costs money. */
import { STAND_IN } from "@/supabase/seed/ids";
import type { AIResult, AIService, ReaderPrompt } from "./types";

const count = (text: string) => Math.max(1, Math.ceil(text.length / 4));

function result<T>(input: string, output: T): AIResult<T> {
  return { output, model: "fake", tokensIn: count(input), tokensOut: count(JSON.stringify(output)), costUsd: 0.0002 };
}

const OUT_OF_SCOPE = /\b(weather|stock|recipe|football)\b/i;

function answer({ system, turns, onDelta }: ReaderPrompt) {
  const question = turns.at(-1)?.content ?? "";
  const title = /ARTICLE TITLE: (.*)/.exec(system)?.[1] ?? "this article";
  const text = OUT_OF_SCOPE.test(question)
    ? `${STAND_IN}: I can only help with "${title}". Ask me something about it.`
    : `${STAND_IN}: here is a plain answer about "${title}". You asked: ${question.slice(0, 200)}`;
  onDelta?.(text);
  return result(system + turns.map((t) => t.content).join(" "), text);
}

export function createFakeAI(): AIService {
  const draft = (brief: string) => {
    const subject = brief.split("\n")[0].slice(0, 60);
    return {
      items: [
        {
          type: "lesson" as const,
          position: 1,
          content: {
            id: "lesson-01", number: 1, phase: "Phase 1", title: `${STAND_IN}: ${subject}`, subtitle: `${STAND_IN}: subtitle`, estimated_time: "~1 hour",
            goal: `${STAND_IN}: the goal of this lesson.`, foundational_reading: [],
            steps: [{ number: 1, id: "lesson-01-s1", title: `${STAND_IN}: first step`, type: "prompt", type_label: "Prompt", content: `${STAND_IN}: what to do.`, commands: [], prompt_guidance: null, example_prompt: null, browser_check: null, inline_articles: [], concept: null }],
            acceptance_criteria: [{ id: "lesson-01-c1", text: `${STAND_IN}: it works.`, kind: "check" }],
            completion_note: `${STAND_IN}: what comes next.`,
          },
        },
        { type: "article" as const, position: 2, content: { title: `${STAND_IN}: ${subject}`, description: `${STAND_IN}: description`, category: "FOUND", content: `${STAND_IN}: the article body.\n\n## Why it matters\n\n${STAND_IN}: a second paragraph.` } },
      ],
    };
  };
  return {
    name: "fake",
    answerQuestion: async (p) => answer(p),
    chat: async (p) => answer(p),
    async sizeIdea({ description, tiers }) {
      const tier = tiers[Math.min(tiers.length - 1, Math.floor(description.length / 300))]?.name ?? "";
      return result(description, { tier, reason: `${STAND_IN}: sized from how much you described.` });
    },
    async intakeTurn({ turns }) {
      const asked = turns.filter((t) => t.role === "user").length;
      const done = asked >= 3;
      return result(turns.map((t) => t.content).join(" "), {
        reply: done ? `${STAND_IN}: thanks, that's enough to plan your course.` : `${STAND_IN}: question ${asked + 1}. Who is it for, and what must it do?`,
        done,
        brief: done ? turns.filter((t) => t.role === "user").map((t) => t.content).join("\n") : null,
      });
    },
    draftContent: async ({ brief }) => result(brief, draft(brief)),
    generateCourse: async ({ brief }) => result(brief, draft(brief)),
    async typeQuestion({ question, types }) {
      return result(question, types[question.length % Math.max(1, types.length)] ?? "");
    },
  };
}
