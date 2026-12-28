import { describe, expect, it } from "vitest";

import { assertTestDatabase, testDatabaseConfigured } from "./guard";

const env = {
  APP_ENV: "test",
  NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co",
  TEST_SUPABASE_PROJECT_REF: "abc",
  SUPABASE_SERVICE_ROLE_KEY: "k",
};

describe("test database guard", () => {
  it("passes for the matching project", () => expect(assertTestDatabase(env)).toBe("abc"));
  it("throws for a different project", () =>
    expect(() => assertTestDatabase({ ...env, TEST_SUPABASE_PROJECT_REF: "zzz" })).toThrow(/does not match/));
  it("throws in production", () =>
    expect(() => assertTestDatabase({ ...env, APP_ENV: "production" })).toThrow(/APP_ENV/));
  it("reports missing variables so runs can skip", () => expect(testDatabaseConfigured({})).toBe(false));
});
