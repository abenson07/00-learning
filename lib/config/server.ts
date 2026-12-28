import type { Store } from "@/lib/db/store";
import { buildConfig, parseConfigValue, type Config, type ConfigKey } from "./registry";

export async function getConfig(store: Store): Promise<Config> {
  return buildConfig(await store.find("system_config"));
}

export async function setConfig<K extends ConfigKey>(store: Store, key: K, raw: unknown): Promise<Config[K]> {
  const value = parseConfigValue(key, raw);
  await store.upsert("system_config", [{ key, value }], ["key"]);
  return value;
}
