import Link from "next/link";

import { Page } from "@/components/admin/ui";
import { cardClass } from "@/components/layout/learner-shell";
import { requireAdminViewer } from "@/lib/server/context";

export default async function AdminHome() {
  const { store } = await requireAdminViewer();
  const [batches, queue, ideas, learners] = await Promise.all([
    store.find("content_batches", { where: { status: ["ready_for_review", "approved", "failed"] } }),
    store.find("content_queue_items", { where: { status: ["open", "in_progress"] } }),
    store.find("idea_projects", { where: { state: ["awaiting_quote", "in_review", "revising", "failed"] } }),
    store.find("profiles", { where: { role: "learner" } }),
  ]);
  const tiles = [
    ["/admin/review", batches.length, "batches to review or publish"],
    ["/admin/queues", queue.length, "items in the queues"],
    ["/admin/review#ideas", ideas.length, "ideas waiting on you"],
    ["/admin/learners", learners.length, "learners"],
  ] as const;
  return (
    <Page title="Admin">
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map(([href, n, label]) => (
          <li key={label}>
            <Link href={href} className={`${cardClass} block hover:shadow-md`}>
              <span className="block text-3xl font-semibold">{n}</span>
              <span className="text-sm text-muted-foreground">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Page>
  );
}
