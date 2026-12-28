import { describe, expect, it, vi } from "vitest";

import { buildConfig } from "@/lib/config/registry";
import { createMemoryStore } from "@/lib/db/memory-store";
import { createFakeAI } from "@/lib/services/ai/fake";
import { labelQuestion } from "./question-type";

const now = new Date("2026-01-01");

describe("question types", () => {
  it("ignores unknown labels and failures", async () => {
    const store = createMemoryStore();
    await store.insert("question_types", [{ name: "What is it" }]);
    await store.insert("ai_messages", [{ id: "m", content: "q", role: "user", thread_id: "t" }]);
    const odd = { ...createFakeAI(), typeQuestion: async () => ({ output: "Nonsense", model: "f", tokensIn: 1, tokensOut: 1, costUsd: 0 }) };
    await labelQuestion(store, odd, buildConfig([]), { id: "m", content: "q", userId: "u" }, now);
    expect((await store.find("ai_messages"))[0].question_type).toBeNull();
    vi.spyOn(console, "error").mockImplementation(() => {});
    const down = { ...createFakeAI(), typeQuestion: () => Promise.reject(new Error("x")) };
    await expect(labelQuestion(store, down, buildConfig([]), { id: "m", content: "q", userId: "u" }, now)).resolves.toBeUndefined();
  });
});
