import Link from "next/link";

import { createClient } from "@/lib/supabase/server";

type ContentBatch = {
  id: string;
  topic_brief: string;
  status: string;
  created_at: string;
};

export default async function AdminBatchesPage() {
  const supabase = await createClient();
  const { data: rawBatches } = await supabase
    .from("content_batches")
    .select("id, topic_brief, status, created_at")
    .order("created_at", { ascending: false });

  const batches = (rawBatches ?? []) as ContentBatch[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Content batches</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Generated content batches awaiting review and publishing.
        </p>
      </div>

      {batches.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No batches yet. Generate one from a track page.
        </p>
      ) : (
        <ul className="space-y-3">
          {batches.map((batch) => (
            <li key={batch.id} className="rounded-md border p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <Link
                  href={`/admin/batches/${batch.id}`}
                  className="font-medium hover:underline"
                >
                  {batch.topic_brief}
                </Link>
                <span className="inline-flex items-center rounded bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                  {batch.status}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Created {new Date(batch.created_at).toLocaleString()}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
