import { describe, expect, it } from "vitest";

import file from "@/lessons-01-07.json";
import { buildContent } from "./index";
import { movieApp } from "./movie-app";

const content = buildContent(new Date("2027-01-01"));

describe("seeded course", () => {
  const steps = movieApp.lessons.flatMap((l) => l.steps);
  it("has 7 lessons and 39 steps with unique ids", () => {
    expect([movieApp.lessons.length, steps.length]).toEqual([7, 39]);
    expect(new Set(steps.map((s) => s.id)).size).toBe(39);
  });
  it("leaves the original wording unchanged", () => {
    const raw = (file as unknown as { lesson_plan: { lessons: { steps: { content: string }[]; acceptance_criteria: string[] }[] } }).lesson_plan;
    raw.lessons.forEach((l, i) => {
      expect(movieApp.lessons[i].steps.map((s) => s.content)).toEqual(l.steps.map((s) => s.content));
      expect(movieApp.lessons[i].acceptance_criteria.map((c) => c.text)).toEqual(l.acceptance_criteria);
    });
  });
  it("gives every step default directions and some all three ways", () => {
    expect(steps.every((s) => s.tool_directions?.default)).toBe(true);
    expect(steps.filter((s) => s.tool_directions?.cursor && s.tool_directions["claude-code"] && s.terminal_way).length).toBeGreaterThanOrEqual(2);
    expect(steps.filter((s) => s.tool_directions?.cursor && s.tool_directions["claude-code"]).length).toBeGreaterThanOrEqual(3);
  });
});

describe("seeded articles", () => {
  it("resolves every article a lesson uses", () => {
    const slugs = new Set(content.article!.map((a) => a.slug));
    for (const l of movieApp.lessons) {
      for (const r of l.foundational_reading) expect(slugs).toContain(r.article_id);
      for (const s of l.steps) for (const a of s.inline_articles) expect(slugs).toContain(a.article_id);
    }
  });
  it("labels invented bodies and keeps the two Postgres versions", () => {
    expect(content.article!.find((a) => a.slug === "WEB-105")!.body_md).toMatch(/^Stand-in text/);
    const id = content.article!.find((a) => a.slug === "postgres-concepts")!.id;
    const versions = content.article_versions!.filter((v) => v.article_id === id);
    expect([versions.length, versions[1].tell_readers]).toEqual([2, true]);
  });
  it("points every quiz passage at a real block", () => {
    for (const q of content.quiz_questions!.filter((q) => q.passage_block_id)) {
      const ids = content.article_versions!.filter((v) => v.article_id === q.passage_article_id).at(-1)!.blocks.map((b) => b.id);
      expect(ids).toContain(q.passage_block_id);
    }
  });
});
