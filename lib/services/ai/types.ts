import { z } from "zod";

export type ChatTurn = { role: "user" | "assistant"; content: string };
export type Usage = { model: string; tokensIn: number; tokensOut: number; costUsd: number | null };
export type AIResult<T> = Usage & { output: T };

export type ReaderPrompt = { system: string; turns: ChatTurn[]; onDelta?: (text: string) => void };

export const sizeSchema = z.object({ tier: z.string(), reason: z.string() });
export const intakeSchema = z.object({ reply: z.string(), done: z.boolean(), brief: z.string().nullable() });
export const draftSchema = z.object({
  items: z.array(z.object({ type: z.enum(["lesson", "article"]), position: z.number(), content: z.record(z.string(), z.unknown()) })).min(1),
});

export interface AIService {
  name: "fake" | "openrouter";
  answerQuestion(prompt: ReaderPrompt): Promise<AIResult<string>>;
  chat(prompt: ReaderPrompt): Promise<AIResult<string>>;
  sizeIdea(input: { description: string; tiers: { name: string; covers: string }[] }): Promise<AIResult<z.infer<typeof sizeSchema>>>;
  intakeTurn(input: { instructions: string; turns: ChatTurn[] }): Promise<AIResult<z.infer<typeof intakeSchema>>>;
  draftContent(input: { instructions: string; brief: string }): Promise<AIResult<z.infer<typeof draftSchema>>>;
  generateCourse(input: { instructions: string; brief: string }): Promise<AIResult<z.infer<typeof draftSchema>>>;
  typeQuestion(input: { question: string; types: string[] }): Promise<AIResult<string>>;
}
