import { describe, expect, it } from "vitest";

import { withDb } from "./helpers";

describe("setup and progress tables", () => {
  it("creates a learner profile on sign-up, never an admin", () =>
    withDb(async (db) => {
      const user = await db.createUser();
      expect((await db.query("select role from profiles where id = $1", [user])).rows).toEqual([{ role: "learner" }]);
    }));
  it("shows a learner only their own progress", () =>
    withDb(async (db) => {
      const a = await db.createUser();
      const b = await db.createUser();
      const track = (await db.query("select id from tracks where slug = 'movie-tracker'")).rows[0].id;
      await db.query("insert into lesson_completions (user_id, track_id, lesson_id) values ($1, $2, 'lesson-01')", [b, track]);
      await db.as(a);
      expect((await db.query("select * from lesson_completions")).rowCount).toBe(0);
      await db.refused("insert into lesson_completions (user_id, track_id, lesson_id) values ($1, $2, 'lesson-02')", [a, track]);
    }));
});
