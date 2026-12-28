import Link from "next/link";

import { LearnerShell } from "@/components/layout/learner-shell";
import { requireAdminViewer } from "@/lib/server/context";

const SECTIONS = [["", "Home"], ["review", "Review"], ["create", "Create"], ["ideas", "Ideas"], ["courses", "Courses"], ["queues", "Queues"], ["learners", "Learners"], ["analytics", "Analytics"], ["flags", "Flags"], ["lists", "Lists"], ["system", "System"]];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdminViewer();
  return (
    <LearnerShell>
      <nav aria-label="Admin" className="-mx-1 mb-6 flex gap-1 overflow-x-auto pb-1">
        {SECTIONS.map(([path, label]) => (
          <Link key={path} href={`/admin${path && `/${path}`}`} className="shrink-0 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">{label}</Link>
        ))}
      </nav>
      {children}
    </LearnerShell>
  );
}
