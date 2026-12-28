import { describe, expect, it, vi } from "vitest";

import { assertTestDatabase } from "./guard";
import { pushMigrations } from "./push";

const files = [{ name: "2.sql", sql: "two" }, { name: "1.sql", sql: "one" }];

describe("applying migrations", () => {
  it("skips applied files and stops at a failure", async () => {
    const query = vi.fn(async (sql: string) => (sql.startsWith("select") ? [{ name: "1.sql" }] : []));
    expect(await pushMigrations(query, files)).toEqual(["2.sql"]);
    const failing = vi.fn(async (sql: string) => {
      if (sql.includes("one")) throw new Error("bad sql");
      return [];
    });
    await expect(pushMigrations(failing, files)).rejects.toThrow("bad sql");
    expect(failing.mock.calls.some(([sql]) => sql.includes("two"))).toBe(false);
  });
  it("refuses a project that isn't the test one", () => {
    expect(() => assertTestDatabase({ APP_ENV: "test", NEXT_PUBLIC_SUPABASE_URL: "https://live.supabase.co", TEST_SUPABASE_PROJECT_REF: "test" })).toThrow();
  });
});
