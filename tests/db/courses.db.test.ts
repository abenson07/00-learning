import { describe, expect, it } from "vitest";

import { withDb } from "./helpers";

describe("courses and access columns", () => {
  it("keeps the expiry of an active enrollment and allows the new states", () =>
    withDb(async (db) => {
      const user = await db.createUser();
      const track = (await db.query("select id from tracks where slug = 'movie-tracker'")).rows[0].id;
      await db.query("insert into track_enrollments (user_id, track_id, status, expires_at) values ($1, $2, 'active', '2030-01-01')", [user, track]);
      const row = (await db.query("select expires_at from track_enrollments where user_id = $1", [user])).rows[0];
      expect(new Date(row.expires_at).getUTCFullYear()).toBeGreaterThan(2028);
      for (const status of ["unstarted", "queued", "completed", "lapsed"]) {
        await db.query("update track_enrollments set status = $1 where user_id = $2", [status, user]);
      }
      await db.refused("update track_enrollments set status = 'nope' where user_id = $1", [user]);
    }));
});
