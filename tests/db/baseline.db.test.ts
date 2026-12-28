import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { withDb } from "./helpers";

describe("baseline migration", () => {
  it("can run twice without changing anything", () =>
    withDb(async (db) => {
      const columns = () => db.query("select table_name, column_name from information_schema.columns where table_schema = 'public' order by 1, 2");
      const before = (await columns()).rows;
      await db.query(readFileSync("supabase/migrations/20250401000000_baseline.sql", "utf8"));
      expect((await columns()).rows).toEqual(before);
    }));
});
