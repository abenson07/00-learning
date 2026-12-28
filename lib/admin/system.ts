import { CONFIG_KEYS, isConfigKey, parseConfigValue, type Config } from "@/lib/config/registry";
import type { Store } from "@/lib/db/store";
import { setClockOffset } from "@/lib/scenarios";
import { DAY_MS } from "@/lib/clock";

export const EDITABLE_KEYS = CONFIG_KEYS.filter((k) => k !== "simulatedClockOffsetMs");

export function parseSetting(key: string, raw: string): unknown {
  if (!isConfigKey(key) || key === "simulatedClockOffsetMs") throw new Error("Unknown setting.");
  const value = key === "backupModels" ? raw.split(/[\n,]/).map((s) => s.trim()).filter(Boolean) : /^-?\d+(\.\d+)?$/.test(raw.trim()) && key !== "speechVoice" ? Number(raw) : raw.trim();
  try {
    return parseConfigValue(key, value);
  } catch {
    throw new Error(`"${raw.slice(0, 40)}" isn't a valid value for ${key}.`);
  }
}

/** Which services are live. Only ever says whether a key is present, never what it is. */
export function serviceStatus(demo: boolean, env: Record<string, string | undefined> = process.env) {
  return [
    { name: "Database", real: !demo },
    { name: "AI (OpenRouter)", real: !demo && Boolean(env.OPENROUTER_API_KEY) },
    { name: "Speech", real: false },
    { name: "Payments", real: false },
    { name: "Email", real: false },
    { name: "Guide checks", real: !demo },
  ];
}

/** Moving time is for test data only. */
export const clockAllowed = (demo: boolean, env: Record<string, string | undefined> = process.env) => demo || env.APP_ENV === "test";

export async function moveClock(store: Store, config: Config, days: number, demo: boolean, env: Record<string, string | undefined> = process.env) {
  if (!clockAllowed(demo, env)) throw new Error("The clock can only be moved on test data.");
  await setClockOffset(store, days === 0 ? 0 : config.simulatedClockOffsetMs + days * DAY_MS);
}
