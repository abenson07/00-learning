/** All "what time is it" questions go through a Clock, so tests and review flows can move time. */
export type Clock = { now(): Date };

export const DAY_MS = 24 * 60 * 60 * 1000;

export const systemClock: Clock = { now: () => new Date() };

export function simulatedClock(offsetMs: number, base: Clock = systemClock): Clock {
  return { now: () => new Date(base.now().getTime() + offsetMs) };
}

export function fixedClock(iso: string): Clock {
  return { now: () => new Date(iso) };
}

/** The simulated offset is ignored in production. */
export function clockFor(offsetMs: number, appEnv: string | undefined = process.env.APP_ENV): Clock {
  return appEnv === "production" || !offsetMs ? systemClock : simulatedClock(offsetMs);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}
