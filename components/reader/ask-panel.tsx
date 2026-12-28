"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

export type Message = { role: "user" | "assistant"; content: string };

type Props = { slug: string; kind: "ask" | "chat"; initial?: Message[]; quote?: string | null; highlightId?: string | null };

/** Question box with a streaming answer and follow-ups. */
export function AskPanel({ slug, kind, initial = [], quote, highlightId }: Props) {
  const [messages, setMessages] = useState<Message[]>(initial);
  const [threadId, setThreadId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; retry: string } | null>(null);
  const [notice, setNotice] = useState(false);

  async function send(question: string) {
    setBusy(true);
    setError(null);
    setText("");
    setMessages((m) => (m.at(-1)?.role === "user" && m.at(-1)!.content === question ? m : [...m, { role: "user", content: question }]));
    let answer = "";
    try {
      const response = await fetch(`/api/reader/${kind}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, question, quote, highlightId, threadId }) });
      if (!response.ok) throw new Error(((await response.json().catch(() => null)) as { error?: string } | null)?.error ?? "Something went wrong.");
      setThreadId(response.headers.get("x-thread-id"));
      setNotice(response.headers.get("x-throttled") === "1");
      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        answer += decoder.decode(value, { stream: true });
        setMessages((m) => (m.at(-1)?.role === "assistant" ? [...m.slice(0, -1), { role: "assistant", content: answer }] : [...m, { role: "assistant", content: answer }]));
      }
    } catch (e) {
      setError({ text: (e as Error).message, retry: question });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      {quote && <blockquote className="border-l-2 border-sage pl-3 text-sm italic">{quote}</blockquote>}
      <ul className="space-y-2" aria-live="polite">
        {messages.map((m, i) => (
          <li key={i} className={`whitespace-pre-wrap rounded-lg px-3 py-2 text-sm ${m.role === "user" ? "ml-8 bg-muted" : "mr-4 border"}`}>{m.content}</li>
        ))}
      </ul>
      {busy && <p className="text-xs text-muted-foreground">Thinking…</p>}
      {notice && <p role="status" className="text-xs text-muted-foreground">You&apos;ve asked a lot lately, so answers are slowed for a while.</p>}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error.text} <button type="button" className="underline" onClick={() => send(error.retry)}>Retry</button>
        </p>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim() && !busy) void send(text.trim());
        }}
      >
        <input value={text} onChange={(e) => setText(e.target.value)} aria-label="Your question" placeholder={messages.length ? "Follow up" : "Ask about this article"} className="min-h-10 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm" />
        <Button disabled={busy || !text.trim()}>Ask</Button>
      </form>
    </div>
  );
}
