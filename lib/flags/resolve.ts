import { getFlagDefinition } from "./registry";

export type FlagValue = boolean | string;
export type FlagSource = "purchase" | "manual" | "abTest";

export type UserFlagRow = {
  key: string;
  value: FlagValue;
  source: FlagSource;
  expiresAt: string | null;
};

export type FlagContext = {
  personal: readonly UserFlagRow[];
  defaults: Readonly<Record<string, FlagValue>>;
  now: Date;
};

export type FlagOrigin = "personal" | "global" | "default" | "dependencyOff";

export type ResolvedFlag = { key: string; value: FlagValue; origin: FlagOrigin; blockedBy?: string };

export function isExpired(expiresAt: string | null, now: Date): boolean {
  return expiresAt !== null && new Date(expiresAt).getTime() <= now.getTime();
}

/** Person's unexpired value, then the admin's global default, then the registry default. */
export function explainFlag(key: string, ctx: FlagContext): ResolvedFlag {
  const def = getFlagDefinition(key);
  for (const dep of def.dependsOn) {
    if (explainFlag(dep, ctx).value === false) {
      return { key, value: false, origin: "dependencyOff", blockedBy: dep };
    }
  }
  const own = ctx.personal.find((row) => row.key === key);
  if (own && !isExpired(own.expiresAt, ctx.now)) return { key, value: own.value, origin: "personal" };
  if (key in ctx.defaults) return { key, value: ctx.defaults[key], origin: "global" };
  return { key, value: def.default, origin: "default" };
}

export function resolveFlag(key: string, ctx: FlagContext): FlagValue {
  return explainFlag(key, ctx).value;
}
