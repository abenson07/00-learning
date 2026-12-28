import { DAY_MS } from "@/lib/clock";

/** A partial day counts as a day. Null for lifetime, unstarted and ended access. */
export function daysLeftLabel(expiresAt: string | null, now: Date): string | null {
  if (!expiresAt) return null;
  const days = Math.ceil((new Date(expiresAt).getTime() - now.getTime()) / DAY_MS);
  if (days <= 0) return null;
  return days === 1 ? "1 day left" : `${days} days left`;
}
