"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";

import { deleteHighlightAction, deleteNoteAction, highlightAction, saveNoteAction } from "@/app/articles/actions";
import { Button } from "@/components/ui/button";
import type { NewHighlight } from "@/lib/reader/marks";
import { findNear, placeBar, rangesFor } from "@/lib/reader/selection";
import { AskPanel, type Message } from "./ask-panel";

export type Highlight = NewHighlight & { id: string; detached: boolean };
export type Note = { id: string; highlightId: string | null; body: string };

type Props = {
  slug: string;
  blockIds: string[];
  highlights: Highlight[];
  notes: Note[];
  chat: Message[];
  can: { highlights: boolean; notes: boolean; ask: boolean; chat: boolean };
};

const blockOf = (node: Node) => (node instanceof Element ? node : node.parentElement)?.closest<HTMLElement>("[data-block-id]");

function offsetIn(block: HTMLElement, node: Node, offset: number) {
  const range = document.createRange();
  range.selectNodeContents(block);
  range.setEnd(node, offset);
  return range.toString().length;
}

function domRange(block: HTMLElement, start: number, end: number): Range | null {
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let seen = 0;
  let started = false;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const length = node.textContent!.length;
    if (!started && seen + length > start) {
      range.setStart(node, start - seen);
      started = true;
    }
    if (started && seen + length >= end) {
      range.setEnd(node, end - seen);
      return range;
    }
    seen += length;
  }
  return null;
}

export function Marks({ slug, blockIds, highlights, notes, chat, can }: Props) {
  const [selection, setSelection] = useState<NewHighlight | null>(null);
  const [noteFor, setNoteFor] = useState<{ highlightId: string | null; id?: string; body: string } | null>(null);
  const [asking, setAsking] = useState<{ quote: string; highlightId: string | null } | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  const run = useCallback((work: () => Promise<unknown>) =>
    start(async () => {
      try {
        await work();
        setFailed(false);
      } catch {
        setFailed(true);
      }
    }), []);

  // Draw with the CSS Custom Highlight API, which handles overlaps without touching the text.
  useEffect(() => {
    if (!("highlights" in CSS) || !can.highlights) return;
    const texts = blockIds.map((id) => ({ id, text: document.getElementById(id)?.textContent ?? "" }));
    const ranges = highlights.filter((h) => !h.detached).flatMap((h) => {
      // Re-find the quote in what is on screen, near where it was saved.
      const first = texts.find((t) => t.id === h.blockId);
      const at = first && h.blockId === h.endBlockId ? findNear(first.text, h.quote, h.startOffset) : -1;
      const anchor = at >= 0 ? { ...h, startOffset: at, endOffset: at + h.quote.length } : h;
      return rangesFor(texts, anchor).map((r) => domRange(document.getElementById(r.blockId)!, r.start, r.end)).filter((r) => r !== null);
    });
    CSS.highlights.set("reader", new Highlight(...ranges));
    return () => void CSS.highlights.delete("reader");
  }, [highlights, blockIds, can.highlights]);

  // Works with mouse and touch: both end in a selection change.
  useEffect(() => {
    const read = () => {
      const s = document.getSelection();
      if (!s || s.isCollapsed || !s.rangeCount) return setSelection(null);
      const range = s.getRangeAt(0);
      const [a, z] = [blockOf(range.startContainer), blockOf(range.endContainer)];
      if (!a || !z) return setSelection(null);
      setSelection({
        blockId: a.id, endBlockId: z.id, quote: s.toString().trim(),
        startOffset: offsetIn(a, range.startContainer, range.startOffset),
        endOffset: offsetIn(z, range.endContainer, range.endOffset),
      });
    };
    document.addEventListener("selectionchange", read);
    return () => document.removeEventListener("selectionchange", read);
  }, []);

  // Placed inside this component, so it scrolls with the text and works in the lesson's side sheet too.
  useLayoutEffect(() => {
    const place = () => {
      const s = document.getSelection();
      if (!root.current || !bar.current || !s?.rangeCount) return;
      const rects = [...s.getRangeAt(0).getClientRects()].filter((r) => r.width > 0);
      if (!rects.length) return;
      const area = root.current.getBoundingClientRect();
      const player = document.querySelector("[role=group][aria-label=Listen]")?.getBoundingClientRect().top ?? Infinity;
      const touch = matchMedia("(pointer: coarse)").matches;
      const { left, top } = placeBar({
        first: rects[0], last: rects[rects.length - 1], bar: bar.current.getBoundingClientRect(), area,
        limit: Math.min(player, innerHeight - (touch ? 72 : 8)),
        // Leaves room for a phone's selection handles.
        gap: touch ? 28 : 8,
      });
      bar.current.style.left = `${left - area.left}px`;
      bar.current.style.top = `${top - area.top}px`;
    };
    place();
    addEventListener("resize", place);
    return () => removeEventListener("resize", place);
  }, [selection]);

  const act = (kind: "highlight" | "note" | "ask") => {
    const picked = selection;
    if (!picked?.quote) return;
    run(async () => {
      const id = can.highlights ? await highlightAction(slug, picked) : null;
      if (kind === "note") setNoteFor({ highlightId: id, body: "" });
      if (kind === "ask") setAsking({ quote: picked.quote, highlightId: id });
      document.getSelection()?.removeAllRanges();
    });
  };

  const noteItem = (note: Note) => (
    <div key={note.id} className="mt-2 rounded-md bg-muted/50 p-2 text-sm">
      <p className="whitespace-pre-wrap">{note.body}</p>
      <div className="mt-1 flex gap-3 text-xs">
        <button type="button" className="underline" onClick={() => setNoteFor({ highlightId: note.highlightId, id: note.id, body: note.body })}>Edit</button>
        <button type="button" className="underline" onClick={() => run(() => deleteNoteAction(note.id))}>Delete note</button>
      </div>
    </div>
  );
  const loose = notes.filter((n) => !n.highlightId || !highlights.some((h) => h.id === n.highlightId));

  return (
    <div ref={root} className="relative space-y-6">
      {failed && <p role="alert" className="text-sm text-destructive">That didn&apos;t save. Try again.</p>}

      {asking && (
        <section aria-label="Ask about the passage" className="rounded-xl border p-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-semibold">Ask about this</h3>
            <button type="button" className="text-xs underline" onClick={() => setAsking(null)}>Close</button>
          </div>
          <AskPanel key={asking.quote} slug={slug} kind="ask" quote={asking.quote} highlightId={asking.highlightId} />
        </section>
      )}

      {(can.highlights || can.notes) && (
        <section aria-label="Your highlights and notes" className="space-y-3 border-t pt-4">
          <h3 className="font-semibold">Your highlights and notes</h3>
          {highlights.length === 0 && loose.length === 0 && <p className="text-sm text-muted-foreground">{can.highlights ? "Select text to highlight it." : "Nothing yet."}</p>}
          <ul className="space-y-3">
            {highlights.map((h) => (
              <li key={h.id} className="border-l-2 border-sage pl-3">
                <p className="text-sm italic">{h.quote}</p>
                {h.detached && <p className="text-xs font-medium">This passage changed</p>}
                <div className="mt-1 flex gap-3 text-xs">
                  {can.notes && <button type="button" className="underline" onClick={() => setNoteFor({ highlightId: h.id, body: "" })}>Add note</button>}
                  <button type="button" className="underline" onClick={() => run(() => deleteHighlightAction(h.id))}>Remove highlight</button>
                </div>
                {notes.filter((n) => n.highlightId === h.id).map(noteItem)}
              </li>
            ))}
          </ul>
          {loose.map(noteItem)}
          {can.notes && !noteFor && <Button size="sm" variant="outline" onClick={() => setNoteFor({ highlightId: null, body: "" })}>Note on this article</Button>}
          {noteFor && (
            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                run(async () => {
                  await saveNoteAction(slug, noteFor);
                  setNoteFor(null);
                });
              }}
            >
              <textarea autoFocus required aria-label="Note" rows={3} value={noteFor.body} onChange={(e) => setNoteFor({ ...noteFor, body: e.target.value })} className="w-full rounded-md border border-input bg-background p-2 text-sm" />
              <div className="flex gap-2">
                <Button size="sm" disabled={pending}>Save note</Button>
                <Button size="sm" variant="ghost" type="button" onClick={() => setNoteFor(null)}>Cancel</Button>
              </div>
            </form>
          )}
        </section>
      )}

      {can.chat && (
        <details className="rounded-xl border p-4">
          <summary className="cursor-pointer font-semibold">Chat about this article</summary>
          <div className="mt-3"><AskPanel slug={slug} kind="chat" initial={chat} quote={selection?.quote} /></div>
        </details>
      )}
      {/* Last, so showing it doesn't push the text down. */}
      {selection?.quote && (can.highlights || can.notes) && (
        <div ref={bar} role="toolbar" aria-label="Selected text" className="absolute left-0 top-0 z-[60] !m-0 flex w-max gap-1 rounded-full border border-border bg-card p-1 shadow-xl" onPointerDown={(e) => e.preventDefault()}>
          {can.highlights && <Button size="sm" variant="ghost" disabled={pending} onClick={() => act("highlight")}>Highlight</Button>}
          {can.notes && <Button size="sm" variant="ghost" disabled={pending} onClick={() => act("note")}>Add note</Button>}
          {can.ask && <Button size="sm" variant="ghost" disabled={pending} onClick={() => act("ask")}>Ask</Button>}
        </div>
      )}
    </div>
  );
}
