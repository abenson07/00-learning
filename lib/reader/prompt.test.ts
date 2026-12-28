import { describe, expect, it } from "vitest";

import { buildReaderPrompt } from "./prompt";
import { visibleBlocks } from "./article";

describe("reader prompt", () => {
  it("leaves out other products' blocks", () => {
    const blocks = [{ id: "1", type: "paragraph" as const, text: "a", product: "firebase" }, { id: "2", type: "paragraph" as const, text: "b", product: "supabase" }];
    expect(visibleBlocks(blocks, new Set(["supabase"])).map((b) => b.text)).toEqual(["b"]);
  });
  it("trims the oldest turns first", () => {
    const turns = ["old", "mid", "new"].map((t) => ({ role: "user" as const, content: t.repeat(1500) }));
    const prompt = buildReaderPrompt({ instructions: "", title: "T", blocks: ["body"], turns });
    expect(prompt.turns.map((t) => t.content.slice(0, 3))).toEqual(["new"]);
    expect(prompt.system).toContain("body");
  });
});
