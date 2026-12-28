import { describe, expect, it } from "vitest";

import { withDb } from "./helpers";

describe("flag and config tables", () => {
  it("lets a learner read only their own flags and write none", () =>
    withDb(async (db) => {
      const a = await db.createUser();
      const b = await db.createUser();
      await db.query("insert into user_flags (user_id, key, value, source) values ($1, 'library', 'false', 'manual')", [b]);
      await db.as(a);
      expect((await db.query("select * from user_flags")).rowCount).toBe(0);
      await db.refused("insert into user_flags (user_id, key, value, source) values ($1, 'library', 'true', 'manual')", [a]);
      await db.as(b);
      expect((await db.query("update user_flags set value = 'true'")).rowCount).toBe(0);
    }));
});
