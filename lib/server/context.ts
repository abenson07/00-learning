import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";

import { clockFor, systemClock, type Clock } from "@/lib/clock";
import { getConfig } from "@/lib/config/server";
import type { Config } from "@/lib/config/registry";
import { createMemoryStore } from "@/lib/db/memory-store";
import { findOne, type Store } from "@/lib/db/store";
import { createSupabaseStore } from "@/lib/db/supabase-store";
import type { Row } from "@/lib/db/types";
import { DEMO_COOKIE, isDemoMode } from "@/lib/demo/mode";
import { loadFlagContext, resolveAll, type Flags } from "@/lib/flags/server";
import { createClient, createServiceRoleClient } from "@/lib/supabase/server";
import { buildSeed } from "@/supabase/seed";

const holder = globalThis as unknown as { __demoStore?: Store };

export async function getStore(): Promise<Store> {
  await connection();
  if (!isDemoMode()) return createSupabaseStore(createServiceRoleClient());
  holder.__demoStore ??= createMemoryStore(buildSeed(systemClock.now()));
  return holder.__demoStore;
}

export async function getViewerId(): Promise<string | null> {
  if (isDemoMode()) return (await cookies()).get(DEMO_COOKIE)?.value ?? null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return (data?.claims?.sub as string | undefined) ?? null;
}

export type Context = {
  store: Store;
  config: Config;
  clock: Clock;
  viewer: Row<"profiles"> | null;
  flags: Flags;
  demo: boolean;
};

/** Everything a screen or action needs, loaded once per request. */
export const getContext = cache(async (): Promise<Context> => {
  const store = await getStore();
  const [config, id] = await Promise.all([getConfig(store), getViewerId()]);
  const clock = clockFor(config.simulatedClockOffsetMs);
  let viewer = id ? await findOne(store, "profiles", { id }) : null;
  if (id && !viewer && store.kind === "supabase") {
    [viewer] = await store.upsert("profiles", [{ id, role: "learner" }], ["id"]);
  }
  const flags = resolveAll(await loadFlagContext(store, clock, viewer?.id ?? null));
  return { store, config, clock, viewer, flags, demo: isDemoMode() };
});

export type Signed = Context & { viewer: Row<"profiles"> };

/** For pages: signed-out visitors go to sign in and come back afterwards. */
export async function requireViewer(returnTo = "/"): Promise<Signed> {
  const context = await getContext();
  if (!context.viewer) redirect(`/auth/login?next=${encodeURIComponent(returnTo)}`);
  return context as Signed;
}

export async function requireAdminViewer(): Promise<Signed> {
  const context = await requireViewer("/admin");
  if (context.viewer.role !== "admin") redirect("/");
  return context;
}
