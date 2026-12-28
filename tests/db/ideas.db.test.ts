import { describe, expect, it } from "vitest";

import { withDb } from "./helpers";

describe("idea privacy", () => {
  it("shows a project to its owner and the admin only", () =>
    withDb(async (db) => {
      const owner = await db.createUser();
      const other = await db.createUser();
      const admin = await db.createUser("admin");
      await db.query("insert into idea_projects (user_id, description) values ($1, 'x')", [owner]);
      for (const [who, n] of [[owner, 1], [admin, 1], [other, 0]] as const) {
        await db.as(who);
        expect((await db.query("select * from idea_projects")).rowCount).toBe(n);
      }
    }));
});
