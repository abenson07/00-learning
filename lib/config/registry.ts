import { z } from "zod";

const DEFAULT_MODEL = "deepseek/deepseek-v4.1-flash";

const count = (d: number) => z.number().int().positive().default(d);
const percent = (d: number) => z.number().min(0).max(100).default(d);
const usd = (d: number) => z.number().min(0).default(d);
const model = z.string().min(1).default(DEFAULT_MODEL);

export const CONFIG_SCHEMAS = {
  defaultAccessDays: count(42),
  manualFlagDefaultDays: count(42),
  quizPassPercent: percent(80),
  abMinReadersPerVersion: count(30),
  guidanceCheckEveryDays: count(7),
  readerAiModel: model,
  ideaIntakeModel: model,
  contentModel: model,
  courseGenerationModel: model,
  questionTypingModel: model,
  backupModels: z.array(z.string().min(1)).default(["qwen/qwen4-35b-a3b", "z-ai/glm-5.3-flash"]),
  modelPriceInPerMillionUsd: usd(0.1),
  modelPriceOutPerMillionUsd: usd(0.3),
  readerCapUsdPer5Hours: usd(0.1),
  readerCapUsdPerWeek: usd(0.5),
  readerAiThrottledPerHour: count(10),
  ideaIntakeBudgetUsd: usd(0.05),
  speechVoice: z.string().default("stand-in"),
  bundleDiscountPercent: percent(0),
  sharedDiscountPercent: percent(0),
  guidedRequestEmail: z.union([z.literal(""), z.email()]).default(""),
  simulatedClockOffsetMs: z.number().int().default(0),
} as const;

export type ConfigKey = keyof typeof CONFIG_SCHEMAS;
export type Config = { [K in ConfigKey]: z.infer<(typeof CONFIG_SCHEMAS)[K]> };

export const CONFIG_KEYS = Object.keys(CONFIG_SCHEMAS) as ConfigKey[];

export function isConfigKey(key: string): key is ConfigKey {
  return Object.hasOwn(CONFIG_SCHEMAS, key);
}

export function parseConfigValue<K extends ConfigKey>(key: K, raw: unknown): Config[K] {
  if (!isConfigKey(key)) throw new Error(`Unknown setting: ${String(key)}`);
  return CONFIG_SCHEMAS[key].parse(raw) as Config[K];
}

/** Stored rows override defaults; a bad stored value falls back to the default. */
export function buildConfig(rows: readonly { key: string; value: unknown }[]): Config {
  const stored = new Map(rows.map((r) => [r.key, r.value]));
  return Object.fromEntries(
    CONFIG_KEYS.map((key) => {
      const parsed = CONFIG_SCHEMAS[key].safeParse(stored.get(key));
      return [key, parsed.success ? parsed.data : CONFIG_SCHEMAS[key].parse(undefined)];
    }),
  ) as Config;
}
