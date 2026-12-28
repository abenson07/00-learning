import { systemClock, type Clock } from "@/lib/clock";
import type { Insert, Query, Store, Where } from "./store";
import type { Row, TableName, Tables } from "./types";

export type MemoryData = { [T in TableName]?: Tables[T][] };

const NO_ID: TableName[] = [
  "profiles", "flag_defaults", "system_config", "admin_texts", "learner_setup", "user_proficiencies", "criterion_progress",
  "lesson_completions", "lesson_plans", "article_reads", "audio_clips", "lesson_version_seen", "listen_positions", "idea_courses",
];

/** Column defaults the database would fill in. */
const DEFAULTS: Partial<Record<TableName, (now: string) => Record<string, unknown>>> = {
  user_flags: (now) => ({ expires_at: null, set_by: null, set_at: now }),
  email_outbox: (now) => ({ sent_at: now }),
  tracks: (now) => ({ description: "", summary: "", is_published: false, access_duration_days: 42, level_id: null, app_name: "", kind: "starter", owner_user_id: null, shared: true, price_cents: 0, ends_live: false, starter_repo_url: null, published_version_id: null, created_at: now, updated_at: now }),
  purchases: (now) => ({ offering: null, discount_percent: 0, created_at: now }),
  track_enrollments: (now) => ({ status: "unstarted", enrolled_at: now, expires_at: null, started_at: null, completed_at: null, source: "purchase", purchase_id: null, sequence_group: null, sequence_position: null, access_days_override: null }),
  lesson_step_progress: (now) => ({ completed_at: now }),
  article: (now) => ({ article_description: null, article_number: null, article_content: null, article_category: null, article_domain: null, category_id: null, product_id: null, derived_from_article_id: null, body_md: null, summary: null, current_version_id: null, proficiency_slugs: [], created_at: now }),
  article_versions: (now) => ({ summary: "", blocks: [], change_summary: null, tell_readers: false, state: "published", published_at: now, source: "admin" }),
  lesson_plan_versions: (now) => ({ state: "published", published_at: now, source: "admin" }),
  article_reads: (now) => ({ read_at: now }),
  quiz_attempts: (now) => ({ answers: {}, first_answers: {}, first_answer_score: null, passed: false, missed_question_ids: [], started_at: now, finished_at: null }),
  highlights: (now) => ({ detached: false, created_at: now }),
  notes: (now) => ({ highlight_id: null, created_at: now, updated_at: now }),
  ai_threads: (now) => ({ highlight_id: null, quote: null, created_at: now }),
  ai_messages: (now) => ({ model: null, tokens_in: null, tokens_out: null, throttled: false, question_type: null, created_at: now }),
  ai_usage_events: (now) => ({ user_id: null, tokens_in: 0, tokens_out: 0, cost_microusd: null, project_id: null, pending: false, at: now }),
  reader_events: (now) => ({ version_id: null, block_id: null, details: {}, at: now }),
  listen_positions: (now) => ({ seconds: 0, updated_at: now }),
  guides: () => ({ watched_urls: [], screenshots: [], status: "unchecked", last_checked_at: null }),
  guide_snapshots: (now) => ({ is_baseline: false, taken_at: now }),
  video_slots: () => ({ lesson_id: null, video_url: null }),
  ab_tests: (now) => ({ started_at: now, ended_at: null, winner: null }),
  review_comments: (now) => ({ item_id: null, block_id: null, quote: null, audio_seconds: null, exceptions: [], round_created: 1, round_resolved: null, created_at: now }),
  content_batches: (now) => ({ track_id: null, status: "pending", created_by: null, source: "alex_text", level_id: null, idea_project_id: null, round: 1, created_at: now }),
  content_batch_items: (now) => ({ review_status: "pending", reviewer_feedback: null, state: "in_review", target: {}, previous_content: null, published_version_id: null, created_at: now }),
  content_queue_items: (now) => ({ article_id: null, topic_id: null, guide_id: null, url: null, status: "open", created_at: now }),
  idea_projects: (now) => ({ level_id: null, suggested_tier_id: null, tier_id: null, offering: null, guided_mode: null, shared: true, state: "describing", brief: null, intake_cost_microusd: 0, quoted_price_cents: null, quoted_course_count: null, failure_reason: null, ready_seen_at: null, created_at: now, updated_at: now }),
  idea_messages: (now) => ({ tokens: 0, created_at: now }),
};

function matches(row: Record<string, unknown>, where: object | undefined): boolean {
  return Object.entries(where ?? {}).every(([key, expected]) => {
    if (expected === undefined) return true;
    if (Array.isArray(expected)) return expected.includes(row[key]);
    return expected === null ? row[key] == null : row[key] === expected;
  });
}

export function createMemoryStore(data: MemoryData = {}, clock: Clock = systemClock): Store & { data: MemoryData } {
  const tables = data as Record<string, Record<string, unknown>[]>;
  const table = (name: TableName) => (tables[name] ??= []);
  const clone = <V>(v: V): V => structuredClone(v);

  const fill = (name: TableName, row: object) => {
    const base: Record<string, unknown> = { ...DEFAULTS[name]?.(clock.now().toISOString()), ...row };
    if (!NO_ID.includes(name) && base.id === undefined) {
      base.id = name === "article" ? Math.max(0, ...table(name).map((r) => Number(r.id))) + 1 : crypto.randomUUID();
    }
    return base;
  };

  const store: Store & { data: MemoryData } = {
    kind: "memory",
    data,
    async find<T extends TableName>(name: T, query: Query<T> = {}) {
      let rows = table(name).filter((r) => matches(r, query.where));
      if (query.orderBy) {
        const key = query.orderBy as string;
        const dir = query.desc ? -1 : 1;
        rows = [...rows].sort((a, b) => {
          const [x, y] = [a[key], b[key]] as [string | number, string | number];
          return x === y ? 0 : x > y ? dir : -dir;
        });
      }
      return clone(rows.slice(0, query.limit)) as unknown as Row<T>[];
    },
    async insert<T extends TableName>(name: T, rows: Insert<T>[]) {
      const created = rows.map((r) => fill(name, clone(r) as object));
      table(name).push(...created);
      return clone(created) as unknown as Row<T>[];
    },
    async update<T extends TableName>(name: T, where: Where<T>, patch: Partial<Row<T>>) {
      const hit = table(name).filter((r) => matches(r, where));
      hit.forEach((r) => Object.assign(r, clone(patch)));
      return clone(hit) as unknown as Row<T>[];
    },
    async upsert<T extends TableName>(name: T, rows: Insert<T>[], conflict: (keyof Row<T> & string)[]) {
      const out: Record<string, unknown>[] = [];
      for (const row of rows) {
        const incoming = clone(row) as Record<string, unknown>;
        const existing = table(name).find((r) => conflict.every((c) => r[c] === incoming[c]));
        if (existing) Object.assign(existing, incoming);
        else table(name).push(fill(name, incoming));
        out.push(existing ?? table(name).at(-1)!);
      }
      return clone(out) as unknown as Row<T>[];
    },
    async remove<T extends TableName>(name: T, where: Where<T>) {
      const rows = table(name);
      const keep = rows.filter((r) => !matches(r, where));
      tables[name] = keep;
      return rows.length - keep.length;
    },
  };
  return store;
}
