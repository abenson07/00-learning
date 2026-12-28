import { cn } from "@/lib/utils";

import type { SidebarRecentItem } from "./app-sidebar";
import { AppSidebar } from "./app-sidebar";

/** Visual chrome for the elevated lesson column (shared with inset panels that should match it). */
export const lessonSurfaceCardChrome =
  "rounded-lg border border-border/80 bg-card text-card-foreground shadow-[0_1px_2px_rgba(15,23,42,0.06),0_8px_24px_-4px_rgba(15,23,42,0.12)] md:rounded-xl";

export type MainAppShellProps = {
  children: React.ReactNode;
  /** When set, replaces the default app sidebar (e.g. lesson plan rail on `/lessons/...`). */
  sidebar?: React.ReactNode;
  sidebarRecentItems?: SidebarRecentItem[] | null;
  /** Merged onto the primary sidebar (e.g. match `bg-background` for a unified shell). */
  sidebarClassName?: string;
  /**
   * `lesson`: main column is an elevated white card (`bg-card`) with shadow on the grey shell.
   */
  mainSurface?: "default" | "lesson";
  /**
   * When `mainSurface="lesson"`, set true to drop outer card chrome (transparent, no border/shadow).
   * Use on home when inner panels carry the elevation.
   */
  lessonMainTransparent?: boolean;
};

export function MainAppShell({
  children,
  sidebar,
  sidebarRecentItems,
  sidebarClassName,
  mainSurface = "default",
  lessonMainTransparent = false,
}: MainAppShellProps) {
  const lesson = mainSurface === "lesson";

  return (
    <div className="flex min-h-svh w-full bg-background">
      {sidebar ?? (
        <AppSidebar className={sidebarClassName} recentItems={sidebarRecentItems} />
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <div
          className={cn(
            "min-h-0 min-w-0 flex-1",
            lesson && "p-3 md:p-5",
          )}
        >
          {lesson ? (
            <div
              className={cn(
                "flex h-full min-h-0 flex-col",
                lessonMainTransparent
                  ? "border-0 bg-transparent shadow-none overflow-visible"
                  : cn("overflow-hidden", lessonSurfaceCardChrome),
              )}
            >
              {children}
            </div>
          ) : (
            children
          )}
        </div>
      </div>
    </div>
  );
}
