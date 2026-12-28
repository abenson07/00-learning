import { describe, expect, it } from "vitest";

import { blockPlainText, parseBlocks, renderBlockHtml } from "./blocks";

describe("markdown blocks", () => {
  it("finds each block type", () => {
    const md = "# Title\n\nA paragraph\nover two lines.\n\n- one\n- two\n\n```js\nconst a = 1;\n\nconst b = 2;\n```\n\n![alt](/x.png)";
    expect(parseBlocks(md).map((b) => b.type)).toEqual(["heading", "paragraph", "list", "list", "code", "image"]);
  });
  it("removes script tags and keeps code examples", () => {
    const [p] = parseBlocks("hello <script>alert(1)</script> world");
    expect(renderBlockHtml(p)).not.toContain("<script");
    const [code] = parseBlocks("```html\n<script>x</script>\n```");
    expect(blockPlainText(code)).toContain("<script>");
  });
  it("keeps product blocks tagged with their product", () => {
    const blocks = parseBlocks("Shared\n\n<!--product:supabase-->\nFirst\n\nSecond\n<!--/product-->\n\nAfter");
    expect(blocks.map((b) => b.product)).toEqual([undefined, "supabase", "supabase", undefined]);
  });
});
