import { findNear, type Anchor, type BlockText } from "./selection";

/** Same block first, then the quote anywhere. null means the passage changed. */
export function reanchor(anchor: Anchor, blocks: BlockText[]): Anchor | null {
  // A quote across blocks is found again by its first and last lines.
  const lines = anchor.quote.split("\n");
  const [first, last] = [lines[0], lines.at(-1)!];
  const ordered = [...blocks].sort((a, b) => Number(b.id === anchor.blockId) - Number(a.id === anchor.blockId));
  for (const block of ordered) {
    const start = findNear(block.text, first, anchor.startOffset);
    if (start < 0) continue;
    if (lines.length === 1) return { ...anchor, blockId: block.id, endBlockId: block.id, startOffset: start, endOffset: start + first.length };
    const end = blocks.slice(blocks.findIndex((b) => b.id === block.id) + 1).find((b) => b.text.startsWith(last));
    if (end) return { ...anchor, blockId: block.id, startOffset: start, endBlockId: end.id, endOffset: last.length };
  }
  return null;
}
