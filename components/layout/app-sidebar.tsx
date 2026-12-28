"use client";

import type { ComponentType } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, GraduationCap, LayoutDashboard, Library, NotebookPen, Settings, UserRound } from "lucide-react";

import { cn } from "@/lib/utils";

export type SidebarRecentItem = {
  href: string;
  title: string;
};

export type NavOptions = { library?: boolean; notebook?: boolean; admin?: boolean };

export function navItems({ library = true, notebook = true, admin = false }: NavOptions = {}) {
  return [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/courses", label: "Courses", icon: GraduationCap },
    ...(library ? [{ href: "/library", label: "Library", icon: Library }] : []),
    ...(notebook ? [{ href: "/notes", label: "My notes", icon: NotebookPen }] : []),
    { href: "/profile", label: "Profile", icon: UserRound },
    { href: "/settings", label: "Settings", icon: Settings },
    ...(admin ? [{ href: "/admin", label: "Admin", icon: Bookmark }] : []),
  ];
}

const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

/** Bottom bar on phones, where the sidebar is hidden. */
export function MobileNav(options: NavOptions) {
  const pathname = usePathname();
  return (
    <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden">
      {navItems(options).slice(0, 5).map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={isActive(pathname, href) ? "page" : undefined}
          className="flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-[11px] text-muted-foreground aria-[current=page]:font-semibold aria-[current=page]:text-foreground"
        >
          <Icon className="size-5" aria-hidden />
          {label}
        </Link>
      ))}
    </nav>
  );
}

function NavItem({
  href,
  label,
  icon: Icon,
  active,
}: {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
        active
          ? "bg-zinc-200/90 text-zinc-900 shadow-sm"
          : "text-zinc-600 hover:bg-zinc-100/90 hover:text-zinc-900",
      )}
    >
      <Icon className="size-[18px] shrink-0 text-zinc-700" aria-hidden />
      {label}
    </Link>
  );
}

export function AppSidebar({
  recentItems,
  className,
  nav,
  footer,
}: {
  recentItems?: SidebarRecentItem[] | null;
  className?: string;
  nav?: NavOptions;
  footer?: React.ReactNode;
}) {
  const pathname = usePathname();

  const showPlaceholders = recentItems == null;
  const list = recentItems ?? [];

  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-svh w-[min(100%,280px)] shrink-0 flex-col overflow-hidden py-6 pl-5 pr-4 text-foreground md:flex",
        className,
      )}
    >
      <Link
        href="/"
        className="mb-7 block pl-1 text-lg font-semibold tracking-tight text-zinc-900"
      >
        Build School
      </Link>

      <nav className="flex flex-col gap-1" aria-label="Primary">
        {navItems(nav).map(({ href, label, icon }) => (
          <NavItem key={href} href={href} label={label} icon={icon} active={isActive(pathname, href)} />
        ))}
      </nav>

      <div className="mt-8 flex min-h-0 flex-1 flex-col">
        <p className="mb-2 pl-1 text-[11px] font-medium uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
          Recently viewed
        </p>
        <div className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto pr-1">
          {showPlaceholders &&
            Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="rounded-md px-2.5 py-2 text-center text-xs text-zinc-500"
              >
                Recently viewed articles
              </div>
            ))}
          {!showPlaceholders && list.length === 0 && (
            <p className="rounded-md px-2.5 py-3 text-center text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              Nothing here yet. Browse the library to get started.
            </p>
          )}
          {!showPlaceholders &&
            list.map((item) => (
              <Link
                key={`${item.href}-${item.title}`}
                href={item.href}
                className="rounded-md px-2.5 py-2 text-left text-xs font-medium leading-snug text-zinc-600 transition-colors hover:bg-zinc-100/80 hover:text-zinc-900"
              >
                <span className="line-clamp-2">{item.title}</span>
              </Link>
            ))}
        </div>
      </div>

      {footer}
    </aside>
  );
}
