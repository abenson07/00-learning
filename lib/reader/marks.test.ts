import { describe, expect, it } from "vitest";

import { personaId } from "@/supabase/seed/learners";
import { testContext } from "@/tests/context";
import { loadArticle } from "./article";
import { createHighlight, deleteHighlight, saveNote } from "./marks";

describe("highlights and notes", () => {
  it("keeps a note when its highlight goes, works without highlights, and logs length not text", async () => {
    const context = await testContext(personaId("midway"));
    const article = await loadArticle(context, "DATA-101");
    if (article.kind !== "open") throw new Error("expected open");
    const block = article.blocks[0].id;
    const h = await createHighlight(context, "DATA-101", { blockId: block, startOffset: 0, endBlockId: block, endOffset: 5, quote: "words" });
    const note = await saveNote(context, "DATA-101", { highlightId: h.id, body: "mine" });
    await deleteHighlight(context, h.id);
    expect((await context.store.find("notes", { where: { id: note.id } }))[0].highlight_id).toBeNull();
    expect(JSON.stringify(await context.store.find("reader_events", { where: { event: "highlight_created", user_id: context.viewer.id } }))).not.toContain("words");
    context.flags.highlights = false;
    await expect(createHighlight(context, "DATA-101", { blockId: block, startOffset: 0, endBlockId: block, endOffset: 5, quote: "x" })).rejects.toThrow();
    await expect(saveNote(context, "DATA-101", { body: "article note" })).resolves.toBeTruthy();
  });
});
