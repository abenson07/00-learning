import { describe, expect, it } from "vitest";

import { isDemoMode } from "./mode";

const db = { NEXT_PUBLIC_SUPABASE_URL: "https://a.supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: "k" };

describe("demo mode", () => {
  it("is on with no database", () => expect(isDemoMode({})).toBe(true));
  it("is on for a preview even with a database", () => expect(isDemoMode({ ...db, VERCEL_ENV: "preview" })).toBe(true));
  it("is off in production with a database", () => expect(isDemoMode({ ...db, VERCEL_ENV: "production" })).toBe(false));
  it("can be forced off", () => expect(isDemoMode({ DEMO_MODE: "0" })).toBe(false));
});
