import { describe, expect, it } from "vitest";

import { personaId } from "@/supabase/seed/learners";
import { testContext } from "@/tests/context";
import { answerAsk, prepareAsk } from "./ask";
import { createFakeAI } from "@/lib/services/ai/fake";

const ask = { slug: "DATA-101", kind: "chat" as const, question: "what is data?", quote: "stored information" };

describe("reader AI", () => {
  it("keeps one chat, quotes the selection, and keeps the question when the answer fails", async () => {
    const context = await testContext(personaId("midway"));
    const first = await prepareAsk(context, ask);
    expect(first.prompt.system).toContain("stored information");
    await expect(answerAsk(context, first, undefined, { ...createFakeAI(), chat: () => Promise.reject(new Error("down")) })).rejects.toThrow();
    const again = await prepareAsk(context, ask);
    expect([again.thread.id, again.asked.id]).toEqual([first.thread.id, first.asked.id]);
    expect(await answerAsk(context, again)).toContain("plain answer");
  });
  it("refuses locked articles and flags that are off", async () => {
    const context = await testContext(personaId("lapsed"));
    await expect(prepareAsk(context, ask)).rejects.toMatchObject({ status: 403 });
    context.flags.articleChat = false;
    await expect(prepareAsk(context, ask)).rejects.toMatchObject({ status: 404 });
  });
  it("lets only ten through when two arrive together over the cap", async () => {
    const context = await testContext(personaId("midway"));
    const at = context.clock.now().toISOString();
    await context.store.insert("ai_usage_events", Array.from({ length: 9 }, () => ({ user_id: context.viewer.id, purpose: "ask", model: "m", cost_microusd: 100_000, at })));
    const both = await Promise.allSettled([prepareAsk(context, ask), prepareAsk(context, ask)]);
    expect(both.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  });
});
