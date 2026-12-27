import { dismissQueueItem, resolveQueueItem } from "@/app/admin/queues/actions";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

type QueueRow = {
  id: string;
  queue_type: string;
  article_id: number | null;
  topic_id: string | null;
  reason: string;
  status: string;
  created_at: string;
  article: { article_name: string | null }[] | null;
  topic: { name: string | null }[] | null;
};

async function resolveItem(itemId: string) {
  "use server";
  await resolveQueueItem(itemId);
}

async function dismissItem(itemId: string) {
  "use server";
  await dismissQueueItem(itemId);
}

export default async function AdminQueuesPage() {
  const supabase = await createClient();

  const { data: rows } = await supabase
    .from("content_queue_items")
    .select(
      "id, queue_type, article_id, topic_id, reason, status, created_at, article:article(article_name), topic:topics(name)",
    )
    .eq("status", "open")
    .order("created_at", { ascending: false });

  const items = (rows ?? []) as QueueRow[];
  const newTopics = items.filter((r) => r.queue_type === "new_topic");
  const updatesNeeded = items.filter((r) => r.queue_type === "update_needed");

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold">Content queues</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Open items waiting for action. Resolve or dismiss each item when handled.
        </p>
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">New Topics</h2>
        {newTopics.length === 0 ? (
          <p className="text-sm text-muted-foreground">No open new-topic items.</p>
        ) : (
          <ul className="space-y-3">
            {newTopics.map((item) => (
              <li key={item.id} className="rounded-md border p-4 space-y-2">
                <p className="text-sm font-medium">{item.reason}</p>
                {item.topic?.[0]?.name && (
                  <p className="text-xs text-muted-foreground">Topic: {item.topic[0].name}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  Added {new Date(item.created_at).toLocaleDateString()}
                </p>
                <div className="flex gap-2 pt-1">
                  <form action={resolveItem.bind(null, item.id)}>
                    <Button type="submit" size="sm">
                      Mark resolved
                    </Button>
                  </form>
                  <form action={dismissItem.bind(null, item.id)}>
                    <Button type="submit" size="sm" variant="outline">
                      Dismiss
                    </Button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Updates Needed</h2>
        {updatesNeeded.length === 0 ? (
          <p className="text-sm text-muted-foreground">No open update-needed items.</p>
        ) : (
          <ul className="space-y-3">
            {updatesNeeded.map((item) => (
              <li key={item.id} className="rounded-md border p-4 space-y-2">
                <p className="text-sm font-medium">{item.reason}</p>
                {item.article?.[0]?.article_name && (
                  <p className="text-xs text-muted-foreground">
                    Article:{" "}
                    <a
                      href={`/admin/articles`}
                      className="underline hover:no-underline"
                    >
                      {item.article[0].article_name}
                    </a>
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  Added {new Date(item.created_at).toLocaleDateString()}
                </p>
                <div className="flex gap-2 pt-1">
                  <form action={resolveItem.bind(null, item.id)}>
                    <Button type="submit" size="sm">
                      Mark resolved
                    </Button>
                  </form>
                  <form action={dismissItem.bind(null, item.id)}>
                    <Button type="submit" size="sm" variant="outline">
                      Dismiss
                    </Button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
