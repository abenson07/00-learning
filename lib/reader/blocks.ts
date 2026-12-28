/** Splits an article's Markdown into the blocks that highlights, audio and quiz links point at. */
import DOMPurify from "isomorphic-dompurify";
import { Marked } from "marked";

import type { Block } from "@/lib/db/types";

export type ParsedBlock = Omit<Block, "id">;

const OPEN = /^<!--product:([a-z0-9-]+)-->$/;
const CLOSE = /^<!--\/product-->$/;
const FENCE = /^(```|~~~)/;
const ITEM = /^\s{0,3}([-*+]|\d+\.)\s+/;

export function parseBlocks(markdown: string): ParsedBlock[] {
  const out: ParsedBlock[] = [];
  let lines: string[] = [];
  let type: Block["type"] = "paragraph";
  let product: string | undefined;
  let fence: string | null = null;

  const flush = () => {
    const text = lines.join("\n").trim();
    if (text) out.push({ type, text, ...(product ? { product } : {}) });
    lines = [];
    type = "paragraph";
  };

  // Product markers may share a line with text in converted articles.
  const source = markdown.replace(/\r\n/g, "\n").replace(/(<!--\/?product(?::[a-z0-9-]+)?-->)/g, "\n$1\n");

  for (const line of source.split("\n")) {
    const trimmed = line.trim();
    if (fence) {
      lines.push(line);
      if (trimmed.startsWith(fence)) {
        fence = null;
        flush();
      }
      continue;
    }
    const open = OPEN.exec(trimmed);
    if (open || CLOSE.test(trimmed)) {
      flush();
      product = open?.[1];
    } else if (FENCE.test(trimmed)) {
      flush();
      type = "code";
      fence = trimmed.slice(0, 3);
      lines.push(line);
    } else if (!trimmed) {
      flush();
    } else if (/^#{1,6}\s/.test(trimmed)) {
      flush();
      type = "heading";
      lines.push(trimmed);
      flush();
    } else if (ITEM.test(line)) {
      flush();
      type = "list";
      lines.push(line);
    } else if (/^!\[[^\]]*\]\([^)]+\)$/.test(trimmed)) {
      flush();
      type = "image";
      lines.push(trimmed);
      flush();
    } else {
      lines.push(line);
    }
  }
  flush();
  return out;
}

const markdown = new Marked({ gfm: true, async: false });
markdown.use({ renderer: { html: () => "" } });

export function renderBlockHtml(block: ParsedBlock): string {
  const html = markdown.parse(block.text) as string;
  return DOMPurify.sanitize(html, { USE_PROFILES: { html: true } }).trim();
}

/** The words a reader sees, used for offsets, audio length and search. */
export function blockPlainText(block: ParsedBlock): string {
  return renderBlockHtml(block)
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .trim();
}
