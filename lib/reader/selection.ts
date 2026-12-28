/** Highlights are anchored by block id, character offsets and the quoted words. */
export type BlockText = { id: string; text: string };
export type Anchor = { blockId: string; startOffset: number; endBlockId: string; endOffset: number; quote: string };

export function quoteFor(blocks: BlockText[], blockId: string, start: number, endBlockId: string, end: number): string {
  const a = blocks.findIndex((b) => b.id === blockId);
  const z = blocks.findIndex((b) => b.id === endBlockId);
  if (a < 0 || z < a) return "";
  if (a === z) return blocks[a].text.slice(start, end);
  return [blocks[a].text.slice(start), ...blocks.slice(a + 1, z).map((b) => b.text), blocks[z].text.slice(0, end)].join("\n");
}

/** Where `quote` sits in `text`, picking the occurrence closest to where it used to be. */
export function findNear(text: string, quote: string, near: number): number {
  let best = -1;
  for (let i = text.indexOf(quote); quote && i >= 0; i = text.indexOf(quote, i + 1)) {
    if (best < 0 || Math.abs(i - near) < Math.abs(best - near)) best = i;
  }
  return best;
}

/** The part of each block an anchor covers. Overlapping anchors each get their own ranges. */
export function rangesFor(blocks: BlockText[], anchor: Anchor): { blockId: string; start: number; end: number }[] {
  const a = blocks.findIndex((b) => b.id === anchor.blockId);
  const z = blocks.findIndex((b) => b.id === anchor.endBlockId);
  if (a < 0 || z < a) return [];
  return blocks.slice(a, z + 1).map((b, i) => ({
    blockId: b.id,
    start: i === 0 ? Math.min(anchor.startOffset, b.text.length) : 0,
    end: i === z - a ? Math.min(anchor.endOffset, b.text.length) : b.text.length,
  }));
}

type Edges = { left: number; right: number; top: number; bottom: number };

/**
 * Where the bar goes, in screen pixels: under the selected text, clear of a phone's own copy menu.
 * Over it when there's no room below, and in view when the selection fills the screen.
 */
export function placeBar({ first, last, bar, area, limit, gap }: { first: Edges; last: Edges; bar: { width: number; height: number }; area: { left: number; right: number }; limit: number; gap: number }) {
  const left = Math.max(area.left, Math.min((last.left + last.right - bar.width) / 2, area.right - bar.width));
  const below = last.bottom + gap;
  const above = first.top - gap - bar.height;
  const top = below + bar.height <= limit ? below : above >= 0 ? above : limit - bar.height;
  return { left, top };
}
