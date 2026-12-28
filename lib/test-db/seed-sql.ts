/** The fake data as SQL, for filling the hosted test database. It empties those tables first. */
import type { MemoryData } from "@/lib/db/memory-store";

/** Parents before children. */
export const SEED_ORDER = [
  "system_config", "flag_defaults", "admin_texts", "question_types", "levels", "products", "proficiencies", "size_tiers",
  "profiles", "tracks", "article", "article_versions", "audio_clips", "lesson_plans", "lesson_plan_versions", "quizzes", "quiz_questions",
  "skill_lessons", "guides", "guide_snapshots", "video_slots", "purchases", "track_enrollments", "user_flags", "learner_setup",
  "user_proficiencies", "criterion_progress", "lesson_completions", "lesson_step_progress", "lesson_version_seen", "quiz_attempts",
  "article_reads", "highlights", "notes", "ai_threads", "ai_messages", "ai_usage_events", "reader_events", "listen_positions",
  "ab_tests", "idea_projects", "idea_messages", "idea_courses", "content_batches", "content_batch_items", "content_queue_items",
  "review_comments", "email_outbox",
];

const quote = (text: string) => `'${text.replaceAll("'", "''")}'`;

export function seedSql(data: MemoryData): string {
  const tables = data as Record<string, Record<string, unknown>[]>;
  const unknown = Object.keys(tables).filter((t) => tables[t]?.length && !SEED_ORDER.includes(t));
  if (unknown.length) throw new Error(`Add to SEED_ORDER: ${unknown.join(", ")}`);
  const statements = [`truncate ${SEED_ORDER.map((t) => `public.${t}`).join(", ")} restart identity cascade`];
  for (const profile of tables.profiles ?? []) {
    statements.push(`insert into auth.users (id, email) values (${quote(String(profile.id))}, ${quote(String(profile.email))}) on conflict do nothing`);
  }
  // Signing a user up may have made a profile; the seeded one replaces it.
  statements.push("delete from public.profiles");
  for (const table of SEED_ORDER) {
    // Rows with the same columns go together, so a column left out gets its default.
    const groups = new Map<string, Record<string, unknown>[]>();
    for (const row of tables[table] ?? []) {
      const columns = Object.keys(row).filter((c) => row[c] !== undefined).sort().join(",");
      groups.set(columns, [...(groups.get(columns) ?? []), row]);
    }
    for (const [columns, rows] of groups) {
      const list = columns.split(",").map((c) => `"${c}"`).join(", ");
      statements.push(`insert into public.${table} (${list}) select ${list} from jsonb_populate_recordset(null::public.${table}, ${quote(JSON.stringify(rows))}::jsonb)`);
    }
  }
  // Ids given by hand don't move the counter on.
  statements.push("select setval(pg_get_serial_sequence('public.article', 'id'), (select coalesce(max(id), 1) from public.article))");
  return `${statements.join(";\n")};`;
}
