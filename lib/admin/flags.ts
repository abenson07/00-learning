import { explainAll, loadFlagContext, setGlobalDefault } from "@/lib/flags/server";
import { FLAGS, getFlagDefinition, parseFlagKey } from "@/lib/flags/registry";
import type { Clock } from "@/lib/clock";
import type { Store } from "@/lib/db/store";

export async function flagTable(store: Store) {
  const [defaults, personal] = await Promise.all([store.find("flag_defaults"), store.find("user_flags")]);
  return FLAGS.map((f) => ({
    ...f,
    current: defaults.find((d) => d.key === f.key)?.value ?? f.default,
    people: new Set(personal.filter((p) => p.key === f.key).map((p) => p.user_id)).size,
  }));
}

export async function setDefault(store: Store, key: string, raw: string) {
  if (parseFlagKey(key)) throw new Error("That flag is set per person.");
  const value = getFlagDefinition(key).values.find((v) => String(v) === raw);
  if (value === undefined) throw new Error("That isn't a value this flag can have.");
  await setGlobalDefault(store, key, value);
}

/** Every flag one person has, where each value comes from and why. */
export async function personFlags(store: Store, clock: Clock, userId: string) {
  return explainAll(await loadFlagContext(store, clock, userId));
}
