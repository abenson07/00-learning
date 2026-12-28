import { describe, expect, it, vi } from "vitest";

import { buildConfig } from "@/lib/config/registry";
import { createMemoryStore } from "@/lib/db/memory-store";
import { createFakeAI } from "./fake";
import { getAI } from "./index";
import { createOpenRouterAI } from "./openrouter";
import { costMicroUsd, recordUsage } from "./usage";

const config = buildConfig([]);
const prompt = { system: "ARTICLE TITLE: Git", turns: [{ role: "user" as const, content: "what is a commit?" }] };
const ok = (content: string) => new Response(JSON.stringify({ choices: [{ message: { content } }], usage: { prompt_tokens: 3, completion_tokens: 4, cost: 0.001 } }));
const make = (fetch: typeof globalThis.fetch) => createOpenRouterAI({ apiKey: "sk-secret", config, fetch, sleep: async () => {} });

describe("fake AI", () => {
  it("repeats itself, refuses off-topic questions and counts tokens", async () => {
    const ai = createFakeAI();
    const a = await ai.answerQuestion(prompt);
    expect(await ai.answerQuestion(prompt)).toEqual(a);
    expect(a.tokensIn).toBeGreaterThan(0);
    expect((await ai.chat({ ...prompt, turns: [{ role: "user", content: "what's the weather" }] })).output).toContain("I can only help");
  });
  it("is what you get in demo mode even with a key", () => expect(getAI(config, { DEMO_MODE: "1", OPENROUTER_API_KEY: "k" }).name).toBe("fake"));
});

describe("OpenRouter", () => {
  it("sends the configured model, then retries and falls back on 429", async () => {
    const fetch = vi.fn().mockResolvedValueOnce(new Response("", { status: 429 })).mockResolvedValueOnce(new Response("", { status: 429 })).mockResolvedValueOnce(ok("hi"));
    const reply = await make(fetch).answerQuestion(prompt);
    const models = fetch.mock.calls.map((c) => JSON.parse(c[1].body).model);
    expect(models).toEqual([config.readerAiModel, config.readerAiModel, config.backupModels[0]]);
    expect(reply.model).toBe(config.backupModels[0]);
  });
  it("repairs invalid JSON once, then fails clearly", async () => {
    const good = vi.fn().mockResolvedValueOnce(ok("nope")).mockResolvedValueOnce(ok('{"tier":"S","reason":"r"}'));
    expect((await make(good).sizeIdea({ description: "x", tiers: [] })).output.tier).toBe("S");
    const bad = vi.fn().mockImplementation(async () => ok("nope"));
    await expect(make(bad).sizeIdea({ description: "x", tiers: [] })).rejects.toThrow("valid JSON");
  });
  it("never puts the key in errors", async () => {
    const error = await make(vi.fn().mockResolvedValue(new Response("sk-secret", { status: 401 }))).answerQuestion(prompt).catch((e: Error) => e.message);
    expect(error).not.toContain("sk-secret");
  });
});

describe("AI cost", () => {
  const usage = { model: "m", tokensIn: 1_000_000, tokensOut: 1_000_000, costUsd: null };
  it("prefers the provider's cost, else uses the price table", () => {
    expect(costMicroUsd({ ...usage, costUsd: 0.5 }, config)).toBe(500_000);
    expect(costMicroUsd(usage, config)).toBe(400_000);
    expect(costMicroUsd({ ...usage, tokensIn: 0, tokensOut: 0 }, config)).toBeNull();
  });
  it("records the call", async () => {
    const store = createMemoryStore();
    await recordUsage(store, config, usage, { userId: "u", purpose: "ask", now: new Date("2026-01-01") });
    expect((await store.find("ai_usage_events"))[0]).toMatchObject({ purpose: "ask", cost_microusd: 400_000 });
  });
});
