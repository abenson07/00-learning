import { describe, expect, it } from "vitest";

import { withDb } from "./helpers";

describe("content policies", () => {
  it("hides lesson plans from visitors and lets only the admin change them", () =>
    withDb(async (db) => {
      const learner = await db.createUser();
      const admin = await db.createUser("admin");
      await db.query("insert into lesson_plans (slug, title, description, content) values ('p', 'p', 'p', '{}')");
      await db.as(null);
      expect((await db.query("select * from lesson_plans")).rowCount).toBe(0);
      await db.as(learner);
      expect((await db.query("update lesson_plans set title = 'x' where slug = 'p'")).rowCount).toBe(0);
      await db.as(admin);
      expect((await db.query("update lesson_plans set title = 'x' where slug = 'p'")).rowCount).toBe(1);
    }));
  it("hides a private generated course from everyone but its owner", () =>
    withDb(async (db) => {
      const owner = await db.createUser();
      const other = await db.createUser();
      await db.query("insert into tracks (slug, title, description, is_published, kind, owner_user_id, shared) values ('secret', 's', 's', true, 'generated', $1, false)", [owner]);
      for (const [who, n] of [[owner, 1], [other, 0], [null, 0]] as const) {
        await db.as(who);
        expect((await db.query("select * from tracks where slug = 'secret'")).rowCount).toBe(n);
      }
    }));
});
