import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { requireAdmin } from "@/lib/auth/get-current-profile";

async function AdminGate({ children }: { children: React.ReactNode }) {
  try {
    await requireAdmin();
  } catch {
    redirect("/");
  }
  return children;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto min-h-svh w-full max-w-5xl p-4 md:p-6">
      <nav className="mb-6 flex flex-wrap gap-4 border-b pb-3 text-sm">
        <Link href="/admin/articles" className="hover:underline">
          Articles
        </Link>
        <Link href="/admin/tracks" className="hover:underline">
          Tracks
        </Link>
        <Link href="/admin/batches" className="hover:underline">
          Content batches
        </Link>
        <Link href="/admin/queues" className="hover:underline">
          Content queues
        </Link>
      </nav>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-md bg-muted" />}>
        <AdminGate>{children}</AdminGate>
      </Suspense>
    </div>
  );
}
