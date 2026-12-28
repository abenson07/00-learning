/** Turns stored article HTML into Markdown, keeping the product markers. */
import TurndownService from "turndown";

export function htmlToMarkdown(html: string): string {
  const turndown = new TurndownService({ headingStyle: "atx", codeBlockStyle: "fenced", bulletListMarker: "-" });
  const marked = html.replace(/<!--(\/?product(?::[a-z0-9-]+)?)-->/g, "<p>PRODUCTMARK[$1]</p>");
  return turndown.turndown(marked).replace(/PRODUCTMARK\\\[([^\]\\]+)\\\]/g, "<!--$1-->").trim();
}
