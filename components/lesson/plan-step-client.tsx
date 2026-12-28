"use client";

import * as React from "react";
import Image from "next/image";

import { copyToClipboard } from "@/lib/copy-to-clipboard";
import { cn } from "@/lib/utils";

export function CopyableCommandBlock({
  commandText,
  exampleOutput,
}: {
  commandText: string;
  exampleOutput?: string | null;
}) {
  const [copied, setCopied] = React.useState(false);

  const onCopy = React.useCallback(async () => {
    const ok = await copyToClipboard(commandText);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  }, [commandText]);

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-foreground">Run in terminal at your root</p>
      <div className="flex items-stretch overflow-hidden rounded-lg bg-zinc-800 dark:bg-zinc-900">
        <pre tabIndex={0} aria-label="Command" className="min-w-0 flex-1 overflow-x-auto p-3.5 font-mono text-[13px] leading-relaxed text-zinc-100">
          <code>{commandText}</code>
        </pre>
        <button
          type="button"
          onClick={onCopy}
          className="flex shrink-0 items-center justify-center border-l border-zinc-700 px-3 text-zinc-100 transition-colors hover:bg-zinc-700/80"
          aria-label={copied ? "Copied" : "Copy command to clipboard"}
        >
          {copied ? (
            <Image
              src="/done.svg"
              alt=""
              width={16}
              height={16}
              className="size-4"
              aria-hidden
            />
          ) : (
            <Image
              src="/copy.svg"
              alt=""
              width={16}
              height={16}
              className="size-4"
              aria-hidden
            />
          )}
        </button>
      </div>
      {exampleOutput ? (
        <div className="space-y-2 pt-1">
          <p className="text-sm font-medium text-foreground">You should see something like:</p>
          <pre className="overflow-x-auto rounded-lg border border-border/80 bg-muted/50 p-4 font-mono text-[12px] leading-relaxed text-foreground/95 whitespace-pre-wrap">
            {exampleOutput}
          </pre>
        </div>
      ) : null}
    </div>
  );
}

export function ExamplePromptCopyLink({ promptText }: { promptText: string }) {
  const [copied, setCopied] = React.useState(false);

  const onClick = React.useCallback(async () => {
    const ok = await copyToClipboard(promptText);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  }, [promptText]);

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "mt-3 text-left text-[13px] text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground",
        copied && "text-emerald-600 dark:text-emerald-400",
      )}
    >
      {copied ? "Copied to clipboard" : "See example prompt"}
    </button>
  );
}
