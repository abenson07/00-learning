import { describe, expect, it } from "vitest";

import { withDb } from "./helpers";

describe("reader privacy", () => {
  it("keeps highlights, notes and threads from the admin and other learners", () =>
    withDb(async (db) => {
      const learner = await db.createUser();
      const other = await db.createUser();
      const admin = await db.createUser("admin");
      const article = (await db.query("insert into article (article_name) values ('t') returning id")).rows[0].id;
      const v = (await db.query("insert into article_versions (article_id, number, title, body_md) values ($1, 1, 't', 'b') returning id", [article])).rows[0].id;
      await db.query("insert into highlights (user_id, article_id, version_id, block_id, end_block_id, start_offset, end_offset, quote) values ($1,$2,$3,'b','b',0,1,'x')", [learner, article, v]);
      await db.query("insert into notes (user_id, article_id, body) values ($1,$2,'n')", [learner, article]);
      const thread = (await db.query("insert into ai_threads (user_id, article_id, kind) values ($1,$2,'chat') returning id", [learner, article])).rows[0].id;
      await db.query("insert into ai_messages (thread_id, role, content) values ($1,'user','q')", [thread]);
      await db.query("insert into reader_events (user_id, article_id, event) values ($1,$2,'ask_sent')", [learner, article]);
      for (const who of [admin, other]) {
        await db.as(who);
        for (const table of ["highlights", "notes", "ai_threads", "ai_messages"]) {
          expect((await db.query(`select * from ${table}`)).rowCount, table).toBe(0);
        }
      }
      await db.as(admin);
      expect((await db.query("select * from reader_events")).rowCount).toBe(1);
      await db.as(other);
      expect((await db.query("select * from reader_events")).rowCount).toBe(0);
    }));
});
