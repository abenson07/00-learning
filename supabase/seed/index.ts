import type { MemoryData } from "@/lib/db/memory-store";
import type { TableName } from "@/lib/db/types";
import { buildActivity } from "./activity";
import { buildContent } from "./content";
import { buildIdeas } from "./ideas";
import { buildLearners } from "./learners";

/** All fake data, relative to `now`. Used by demo mode, tests and the database seed. */
export function buildSeed(now: Date): MemoryData {
  const content = buildContent(now);
  const out: Record<string, unknown[]> = {};
  for (const part of [content, buildLearners(now, content.quiz_questions!, content.quizzes!), buildActivity(now, content), buildIdeas(now)]) {
    for (const [table, rows] of Object.entries(part) as [TableName, unknown[]][]) (out[table] ??= []).push(...rows);
  }
  // A copy: the demo store changes rows in place, and a reset must start clean.
  return structuredClone(out) as MemoryData;
}
