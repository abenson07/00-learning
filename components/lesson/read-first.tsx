import { FileText } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import type { FoundationalReading } from "@/lib/curriculum/lesson-plan-data";

export type ReadingCard = FoundationalReading & { read: boolean; updated: boolean; refresher: boolean };

export function ReadFirst({ items, path }: { items: ReadingCard[]; path: string }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="read-first" className="space-y-3">
      <h2 id="read-first" className="text-lg font-semibold">Read first</h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <li key={item.article_id}>
            <Link href={`${path}?read=${encodeURIComponent(item.article_id)}`} scroll={false} className="flex h-full gap-3 rounded-xl border border-border/80 bg-muted/30 p-4 hover:bg-muted/60">
              <FileText className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
              <span className="min-w-0 space-y-1">
                <span className="block text-sm font-medium">{item.title}</span>
                <span className="block text-[13px] text-muted-foreground">{item.reason}</span>
                <span className="flex flex-wrap gap-1">
                  {item.read && <Badge variant="secondary">Read</Badge>}
                  {item.updated && <Badge>Updated</Badge>}
                  {item.refresher && <Badge variant="outline">Optional refresher</Badge>}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
