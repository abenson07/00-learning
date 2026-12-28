import { describe, expect, it } from "vitest";

import { withDb } from "./helpers";

/**
 * Who the database itself lets in. "admin": only an admin reads or writes. "own": a learner reads their rows.
 * "public": anyone reads. No table lets a learner write; the server does that after checking.
 */
const MATRIX: Record<"admin" | "own" | "public", string[]> = {
  admin: ["ab_tests", "admin_texts", "article", "article_versions", "audio_clips", "content_batch_items", "content_batches", "content_queue_items", "email_outbox", "flag_defaults", "guide_snapshots", "guides", "lesson_plan_versions", "lesson_plans", "question_types", "quiz_questions", "quizzes", "review_comments", "skill_lessons", "system_config", "video_slots"],
  own: ["ai_messages", "ai_threads", "ai_usage_events", "article_reads", "criterion_progress", "highlights", "idea_courses", "idea_messages", "idea_projects", "learner_setup", "lesson_completions", "lesson_step_progress", "lesson_version_seen", "listen_positions", "notes", "profiles", "purchases", "quiz_attempts", "reader_events", "track_enrollments", "user_flags", "user_proficiencies"],
  public: ["categories", "levels", "products", "proficiencies", "size_tiers", "topic_mappings", "topics", "tracks"],
};

describe("access matrix", () => {
  it("covers every table, with row security on", () =>
    withDb(async (db) => {
      const tables = (await db.query("select c.relname as name, c.relrowsecurity as rls from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' order by 1")).rows;
      expect(tables.map((t) => t.name)).toEqual(Object.values(MATRIX).flat().sort());
      expect(tables.filter((t) => !t.rls)).toEqual([]);
    }));
  it("gives learners and visitors no write policy anywhere", () =>
    withDb(async (db) => {
      const writes = (await db.query("select tablename, policyname, qual, with_check from pg_policies where schemaname = 'public' and cmd <> 'SELECT'")).rows;
      for (const p of writes) expect(`${p.qual} ${p.with_check}`, `${p.tablename}.${p.policyname}`).toMatch(/admin/);
    }));
  it("shows visitors nothing outside the public tables, and learners no admin table", () =>
    withDb(async (db) => {
      const learner = await db.createUser();
      await db.query("insert into admin_texts (key, body) values ('drafting', 'x') on conflict do nothing");
      for (const [who, hidden] of [[null, [...MATRIX.admin, ...MATRIX.own]], [learner, MATRIX.admin]] as const) {
        await db.as(who);
        for (const table of hidden) {
          await db.query("savepoint t");
          const rows = await db.query(`select 1 from public.${table}`).then((r) => r.rowCount, () => 0);
          await db.query("rollback to savepoint t");
          expect(rows, table).toBe(0);
        }
      }
    }));
});
