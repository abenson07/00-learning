import type { Clock } from "@/lib/clock";
import { findOne, type Store } from "@/lib/db/store";
import { explainFlag, type FlagContext, type FlagValue, type ResolvedFlag } from "./resolve";
import { FLAGS } from "./registry";

export type Flags = Record<string, FlagValue>;

export async function loadFlagContext(store: Store, clock: Clock, userId: string | null): Promise<FlagContext> {
  const [personal, defaults] = await Promise.all([
    userId ? store.find("user_flags", { where: { user_id: userId } }) : Promise.resolve([]),
    store.find("flag_defaults"),
  ]);
  return {
    personal: personal.map((r) => ({ key: r.key, value: r.value, source: r.source, expiresAt: r.expires_at })),
    defaults: Object.fromEntries(defaults.map((d) => [d.key, d.value])),
    now: clock.now(),
  };
}

/** Every registry flag plus the person's own keyed flags (course:slug and so on). */
export function resolveAll(ctx: FlagContext): Flags {
  const keys = new Set([...FLAGS.map((f) => f.key), ...ctx.personal.map((p) => p.key)]);
  return Object.fromEntries([...keys].map((k) => [k, explainFlag(k, ctx).value]));
}

export function explainAll(ctx: FlagContext): ResolvedFlag[] {
  return Object.keys(resolveAll(ctx)).map((k) => explainFlag(k, ctx));
}

export async function getFlag(store: Store, clock: Clock, userId: string | null, key: string): Promise<FlagValue> {
  return explainFlag(key, await loadFlagContext(store, clock, userId)).value;
}

export async function setGlobalDefault(store: Store, key: string, value: FlagValue) {
  await store.upsert("flag_defaults", [{ key, value }], ["key"]);
}

export async function hasProfile(store: Store, userId: string) {
  return Boolean(await findOne(store, "profiles", { id: userId }));
}
