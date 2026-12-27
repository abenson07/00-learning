import { redirect } from "next/navigation";

import { requireAdmin } from "@/lib/auth/get-current-profile";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  try {
    await requireAdmin();
  } catch {
    redirect("/");
  }

  return (
    <div className="mx-auto min-h-svh w-full max-w-5xl p-4 md:p-6">
      <nav className="mb-6 flex flex-wrap gap-4 border-b pb-3 text-sm">
        <a href="/admin/articles" className="hover:underline">
          Articles
        </a>
        <a href="/admin/tracks" className="hover:underline">
          Tracks
        </a>
        <a href="/admin/batches" className="hover:underline">
          Content batches
        </a>
        <a href="/admin/queues" className="hover:underline">
          Content queues
        </a>
      </nav>
      {children}
    </div>
  );
}
