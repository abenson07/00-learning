import { describe, expect, it } from "vitest";

import { withDb } from "./helpers";

describe("enrollment write lock", () => {
  it("stops a learner extending or creating their own access", () =>
    withDb(async (db) => {
      const user = await db.createUser();
      const track = (await db.query("select id from tracks where slug = 'movie-tracker'")).rows[0].id;
      await db.query("insert into track_enrollments (user_id, track_id, status) values ($1, $2, 'active')", [user, track]);
      await db.as(user);
      expect((await db.query("update track_enrollments set expires_at = '2999-01-01'")).rowCount).toBe(0);
      expect((await db.query("select * from track_enrollments")).rowCount).toBe(1);
      await db.refused("insert into track_enrollments (user_id, track_id) values ($1, $2)", [user, track]);
    }));
});
