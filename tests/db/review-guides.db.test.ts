import { describe, expect, it } from "vitest";

import { withDb } from "./helpers";

describe("review and guide tables", () => {
  it("shows learners nothing", () =>
    withDb(async (db) => {
      const learner = await db.createUser();
      await db.query("insert into guides (name, service) values ('g', 's')");
      await db.query("insert into video_slots (title, placement) values ('v', 'dashboard')");
      await db.as(learner);
      for (const table of ["guides", "guide_snapshots", "video_slots", "ab_tests", "review_comments"]) {
        expect((await db.query(`select * from ${table}`)).rowCount, table).toBe(0);
      }
    }));
});
