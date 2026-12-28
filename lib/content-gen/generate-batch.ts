import Anthropic from "@anthropic-ai/sdk";

import type { ContentBatchItemType, DraftArticleContent, DraftLessonContent } from "./types";

export type GeneratedBatchItem =
  | { type: "lesson"; content: DraftLessonContent; position: number }
  | { type: "article"; content: DraftArticleContent; position: number };

const SYSTEM_PROMPT = `You are a curriculum designer generating structured learning content.
Return a JSON array of content items. Each item must have a "type" field ("lesson" or "article") and a "content" field matching the requested schema.
Respond with raw JSON only — no markdown fences, no explanation.`;

function stripFences(raw: string): string {
  return raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "").trim();
}

function buildUserPrompt(topicBrief: string): string {
  return `Generate a content batch for the following topic:

${topicBrief}

Return a JSON array where each element has:
- "type": "lesson" | "article"
- "position": integer (1-indexed ordering)
- "content": object matching the schema for the type:

Lesson schema (DraftLessonContent):
{
  "id": string,
  "phase": string,
  "title": string,
  "subtitle": string,
  "estimated_time": string,
  "goal": string,
  "foundational_reading": Array<{ article_id: string, title: string, reason: string }>,
  "steps": Array<{
    "number": number,
    "title": string,
    "type": string,
    "type_label": string,
    "content": string,
    "commands": string[],
    "command_example_output": string | null,
    "prompt_guidance": string | null,
    "example_prompt": string | null,
    "browser_check": string | null,
    "inline_articles": Array<{ article_id: string, note: string }>,
    "concept": { "title": string, "body": string } | null
  }>,
  "acceptance_criteria": Array<{ "id": string, "text": string, "kind": "check" | "report_back", "report_prompt": string | null }>,
  "completion_note": string
}

Article schema (DraftArticleContent):
{
  "title": string,
  "description": string,
  "category": string,
  "content": string
}`;
}

export async function generateTrackContentBatch(
  topicBrief: string,
): Promise<GeneratedBatchItem[]> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not set");

  const model = process.env.CONTENT_GENERATION_MODEL ?? "claude-sonnet-5";

  const client = new Anthropic({ apiKey });

  const message = await client.messages.create({
    model,
    max_tokens: 8192,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: buildUserPrompt(topicBrief) }],
  });

  const block = message.content.find((b) => b.type === "text");
  if (!block || block.type !== "text") {
    throw new Error("No text response from model");
  }

  const raw = stripFences(block.text);
  const parsed = JSON.parse(raw) as Array<{
    type: ContentBatchItemType;
    position: number;
    content: DraftLessonContent | DraftArticleContent;
  }>;

  return parsed.map((item) => ({
    type: item.type,
    position: item.position,
    content: item.content,
  })) as GeneratedBatchItem[];
}
