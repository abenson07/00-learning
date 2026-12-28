import { clockFor } from "@/lib/clock";
import { buildConfig } from "@/lib/config/registry";
import { createMemoryStore } from "@/lib/db/memory-store";
import { findOne } from "@/lib/db/store";
import { loadFlagContext, resolveAll } from "@/lib/flags/server";
import type { Signed } from "@/lib/server/context";
import { buildSeed } from "@/supabase/seed";

/** A signed-in request context over fresh fake data. */
export async function testContext(userId: string): Promise<Signed> {
  const clock = clockFor(0);
  const store = createMemoryStore(buildSeed(clock.now()), clock);
  const viewer = (await findOne(store, "profiles", { id: userId }))!;
  const flags = resolveAll(await loadFlagContext(store, clock, userId));
  return { store, clock, viewer, flags, config: buildConfig(await store.find("system_config")), demo: true };
}
