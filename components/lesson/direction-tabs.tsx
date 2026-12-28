"use client";

import { useState } from "react";

import type { Direction } from "@/lib/lessons/directions";

/** Tabs for how to do a step. The pick is remembered for the whole course. */
export function DirectionTabs({ options, selected, cookie, id }: { options: Direction[]; selected: string; cookie: string; id: string }) {
  const [current, setCurrent] = useState(selected);
  const option = options.find((o) => o.key === current) ?? options[0];
  const body = option.text.split(/\n\n+/).map((para, i) => <p key={i} className="text-pretty">{para}</p>);
  if (options.length === 1) return <div className="space-y-3 text-[15px] leading-relaxed">{body}</div>;

  const pick = (key: string) => {
    setCurrent(key);
    document.cookie = `${cookie}=${key}; path=/; max-age=31536000; samesite=lax`;
  };
  return (
    <div>
      <div role="tablist" aria-label="How you're working" className="flex flex-wrap gap-1">
        {options.map((o, i) => (
          <button
            key={o.key}
            id={`${id}-${o.key}`}
            type="button"
            role="tab"
            aria-selected={o.key === option.key}
            aria-controls={`${id}-panel`}
            tabIndex={o.key === option.key ? 0 : -1}
            onClick={() => pick(o.key)}
            onKeyDown={(e) => {
              const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
              if (!step) return;
              const next = options[(i + step + options.length) % options.length];
              pick(next.key);
              document.getElementById(`${id}-${next.key}`)?.focus();
            }}
            className="min-h-9 rounded-full border border-border px-3 text-xs font-medium aria-selected:bg-foreground aria-selected:text-background"
          >
            {o.label}
          </button>
        ))}
      </div>
      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${option.key}`} className="mt-3 space-y-3 text-[15px] leading-relaxed">
        {body}
      </div>
    </div>
  );
}
