import { describe, expect, it } from "vitest";

import { withDb } from "./helpers";

describe("quiz privacy", () => {
  it("hides questions from learners and other people's attempts", () =>
    withDb(async (db) => {
      const a = await db.createUser();
      const b = await db.createUser();
      await db.query("insert into lesson_plans (slug, title, description, content) values ('q', 'q', 'q', '{}')");
      const v = (await db.query("insert into lesson_plan_versions (lesson_plan_slug, number, content) values ('q', 1, '{}') returning id")).rows[0].id;
      const quiz = (await db.query("insert into quizzes (lesson_plan_version_id, lesson_id) values ($1, 'l1') returning id", [v])).rows[0].id;
      await db.query("insert into quiz_questions (quiz_id, position, text, choices, correct_choice_id) values ($1, 1, 't', '[]', 'a')", [quiz]);
      await db.query("insert into quiz_attempts (user_id, quiz_id, attempt_number) values ($1, $2, 1)", [b, quiz]);
      await db.as(a);
      expect((await db.query("select * from quiz_questions")).rowCount).toBe(0);
      expect((await db.query("select * from quiz_attempts")).rowCount).toBe(0);
    }));
});
