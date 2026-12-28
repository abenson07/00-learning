import type { Store } from "@/lib/db/store";
import { effectiveStatus } from "./rules";

/** Marks ended courses as lapsed. Progress is never touched, and running it twice is harmless. */
export async function sweepLapsed(store: Store, now: Date, userId?: string): Promise<number> {
  const open = await store.find("track_enrollments", { where: { status: ["active", "completed"], ...(userId ? { user_id: userId } : {}) } });
  const ended = open.filter((e) => effectiveStatus(e, now) === "lapsed");
  if (ended.length) await store.update("track_enrollments", { id: ended.map((e) => e.id) }, { status: "lapsed" });
  return ended.length;
}
