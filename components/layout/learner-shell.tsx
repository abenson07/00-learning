import { daysLeftLabel } from "@/lib/access/days-left";
import { getContext } from "@/lib/server/context";
import { AppSidebar, MobileNav } from "./app-sidebar";
import { MainAppShell } from "./main-app-shell";

/** The frame around learner pages: sidebar on desktop, bottom bar on phones. */
export async function LearnerShell({ children, sidebar }: { children: React.ReactNode; sidebar?: React.ReactNode }) {
  const { store, clock, viewer, flags } = await getContext();
  const nav = { library: flags.library === true, notebook: flags.notebook === true, admin: viewer?.role === "admin" };
  let left: string | null = null;
  if (viewer && flags.daysLeft === true) {
    const active = await store.find("track_enrollments", { where: { user_id: viewer.id, status: "active" }, orderBy: "started_at", desc: true, limit: 1 });
    left = daysLeftLabel(active[0]?.expires_at ?? null, clock.now());
  }
  return (
    <MainAppShell
      topNav={false}
      sidebar={sidebar ?? <AppSidebar nav={nav} recentItems={[]} footer={left ? <p className="mt-6 px-1 text-xs text-muted-foreground">{left} on your current course</p> : null} />}
    >
      <main className="mx-auto w-full max-w-5xl px-4 pb-24 pt-6 md:px-8 md:pb-12">
        {left && <p className="mb-4 text-xs text-muted-foreground md:hidden">{left}</p>}
        {children}
      </main>
      <MobileNav {...nav} />
    </MainAppShell>
  );
}

export function PageHeader({ title, description, children }: { title: string; description?: string; children?: React.ReactNode }) {
  return (
    <header className="mb-6">
      <h1 className="text-balance text-2xl font-semibold tracking-tight md:text-3xl">{title}</h1>
      {description && <p className="mt-1 text-pretty text-sm text-muted-foreground md:text-base">{description}</p>}
      {children}
    </header>
  );
}

export const cardClass = "rounded-xl border border-border/80 bg-card p-5 text-card-foreground shadow-sm";
