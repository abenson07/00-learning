import { describe, expect, it } from "vitest";

import { seedSql } from "@/lib/test-db/seed-sql";
import { buildSeed } from "@/supabase/seed";
import { withDb } from "./helpers";

describe("seeding the database", () => {
  it("fits the schema, and can run twice", () =>
    withDb(async (db) => {
      const data = buildSeed(new Date("2026-06-01T00:00:00Z"));
      await db.query(seedSql(data));
      await db.query(seedSql(data));
      expect((await db.query("select count(*)::int as n from profiles")).rows[0].n).toBe(data.profiles!.length);
    }));
});
