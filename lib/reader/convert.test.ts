import { describe, expect, it } from "vitest";

import { createMemoryStore } from "@/lib/db/memory-store";
import { htmlToMarkdown } from "./convert";
import { convertArticles } from "./convert-articles";

const html = '<h2>Title</h2><ul><li>one</li></ul><p><a href="https://x.test">link</a></p><pre><code>npm i</code></pre><!--product:cursor--><p>Cursor only</p><!--/product-->';

describe("HTML to Markdown", () => {
  it("keeps headings, lists, links, code and product markers", () => {
    const md = htmlToMarkdown(html);
    for (const part of ["## Title", "-   one", "[link](https://x.test)", "```\nnpm i\n```", "<!--product:cursor-->", "<!--/product-->"]) expect(md).toContain(part);
  });
  it("changes nothing on a second run, or on a dry run", async () => {
    const store = createMemoryStore();
    await store.insert("article", [{ id: 1, slug: "a", article_name: "A", article_content: html }]);
    expect(await convertArticles(store, new Date("2026-01-01"), false)).toEqual(["a"]);
    expect(await store.find("article_versions")).toHaveLength(0);
    await convertArticles(store, new Date("2026-01-01"), true);
    expect(await convertArticles(store, new Date("2026-01-01"), true)).toEqual([]);
    expect(await store.find("article_versions")).toHaveLength(1);
  });
});
