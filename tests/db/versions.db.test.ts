import { describe, it } from "vitest";

import { withDb } from "./helpers";

describe("versions", () => {
  it("refuses two versions with the same number", () =>
    withDb(async (db) => {
      const article = (await db.query("insert into article (article_name) values ('t') returning id")).rows[0].id;
      const insert = "insert into article_versions (article_id, number, title, body_md) values ($1, 1, 't', 'b')";
      await db.query(insert, [article]);
      await db.refused(insert, [article]);
    }));
});
