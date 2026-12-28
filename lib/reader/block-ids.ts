import type { Block } from "@/lib/db/types";
import type { ParsedBlock } from "./blocks";

const SAME_ENOUGH = 0.8;

function bigrams(text: string): Map<string, number> {
  const clean = text.toLowerCase().replace(/\s+/g, " ").trim();
  const out = new Map<string, number>();
  for (let i = 0; i < clean.length - 1; i++) {
    const g = clean.slice(i, i + 2);
    out.set(g, (out.get(g) ?? 0) + 1);
  }
  return out;
}

export function similarity(a: string, b: string): number {
  if (a === b) return 1;
  const [x, y] = [bigrams(a), bigrams(b)];
  let shared = 0;
  let total = 0;
  for (const n of x.values()) total += n;
  for (const [g, n] of y) {
    total += n;
    shared += Math.min(n, x.get(g) ?? 0);
  }
  return total ? (2 * shared) / total : 0;
}

export function hashText(text: string): string {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}

/** Unchanged or nearly unchanged blocks keep their id so highlights and notes survive edits. */
export function assignBlockIds(next: ParsedBlock[], previous: readonly Block[] = []): Block[] {
  const free = [...previous];
  const ids: (string | null)[] = next.map((block) => {
    const i = free.findIndex((p) => p.text === block.text && p.product === block.product);
    return i < 0 ? null : free.splice(i, 1)[0].id;
  });
  next.forEach((block, n) => {
    if (ids[n]) return;
    let best = -1;
    let score = SAME_ENOUGH;
    free.forEach((p, i) => {
      const s = similarity(p.text, block.text);
      if (p.type === block.type && s >= score) [best, score] = [i, s];
    });
    if (best >= 0) ids[n] = free.splice(best, 1)[0].id;
  });
  const used = new Set([...previous.map((p) => p.id), ...ids.filter(Boolean)]);
  return next.map((block, n) => {
    let id = ids[n];
    if (!id) {
      const base = `b${hashText(block.text)}`;
      id = base;
      for (let k = 2; used.has(id); k++) id = `${base}-${k}`;
      used.add(id);
    }
    return { id, ...block };
  });
}
