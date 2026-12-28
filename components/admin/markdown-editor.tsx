"use client";

import DOMPurify from "isomorphic-dompurify";
import { marked } from "marked";
import { useMemo, useState } from "react";

import { inputClass } from "./input-class";

export function MarkdownEditor({ name, initial }: { name: string; initial: string }) {
  const [value, setValue] = useState(initial);
  const html = useMemo(() => DOMPurify.sanitize(marked.parse(value) as string), [value]);
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <label className="block text-sm font-medium">
        Text (Markdown)
        <textarea name={name} value={value} onChange={(e) => setValue(e.target.value)} rows={18} className={`mt-1 font-mono ${inputClass}`} />
      </label>
      <div>
        <p className="text-sm font-medium">Preview</p>
        <div className="prose prose-sm mt-1 max-h-[28rem] max-w-none overflow-auto rounded-md border p-3" dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </div>
  );
}
