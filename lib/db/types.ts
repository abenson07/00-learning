/** Hand-written row types, one per table, matching supabase/migrations. */
import type { LessonPlanContent } from "@/lib/curriculum/lesson-plan-data";
import type { FlagSource, FlagValue } from "@/lib/flags/resolve";

export type Iso = string;
export type EnrollmentStatus = "unstarted" | "queued" | "active" | "completed" | "lapsed";
export type ContentState = "draft" | "in_review" | "revising" | "approved" | "published" | "superseded";
export type ItemType = "lesson" | "article" | "quiz" | "summary" | "audio";
export type IdeaState =
  | "describing" | "awaiting_quote" | "awaiting_payment" | "intake" | "generating"
  | "in_review" | "revising" | "failed" | "ready";

export type Block = { id: string; type: "paragraph" | "heading" | "list" | "code" | "image"; text: string; product?: string };
export type QuizChoice = { id: string; text: string };

export type Tables = {
  profiles: { id: string; role: "learner" | "admin"; email: string; display_name: string | null; selected_product_id: string | null; last_seen_at: Iso | null; created_at: Iso };
  user_flags: { id: string; user_id: string; key: string; value: FlagValue; source: FlagSource; expires_at: Iso | null; set_by: string | null; set_at: Iso };
  flag_defaults: { key: string; value: FlagValue };
  system_config: { key: string; value: unknown };
  admin_texts: { key: "drafting" | "reader_ai" | "intake"; body: string };
  question_types: { id: string; name: string; position: number };
  email_outbox: { id: string; to: string; subject: string; body: string; sent_at: Iso };

  levels: { id: string; slug: string; name: string; position: number; description: string; generation_template: string };
  tracks: {
    id: string; slug: string; title: string; description: string; summary: string; is_published: boolean;
    access_duration_days: number | null; level_id: string | null; app_name: string; kind: "starter" | "generated";
    owner_user_id: string | null; shared: boolean; price_cents: number; ends_live: boolean; starter_repo_url: string | null;
    published_version_id: string | null; created_at: Iso; updated_at: Iso;
  };
  purchases: { id: string; user_id: string; items: string[]; price_cents: number; discount_percent: number; offering: string | null; receipt_id: string; idempotency_key: string; created_at: Iso };
  size_tiers: { id: string; name: string; covers: string; course_count: number; price_cents: number; position: number; is_custom: boolean };
  track_enrollments: {
    id: string; user_id: string; track_id: string; status: EnrollmentStatus; enrolled_at: Iso; expires_at: Iso | null;
    started_at: Iso | null; completed_at: Iso | null; source: "purchase" | "manual"; purchase_id: string | null;
    sequence_group: string | null; sequence_position: number | null; access_days_override: number | null;
  };

  products: { id: string; slug: string; name: string; kind: "coding_tool" | "platform" };
  proficiencies: { id: string; slug: string; name: string; description: string; learnable_by_hand: boolean; badge_name: string | null; badge_image_path: string | null; badge_description: string | null };
  learner_setup: { user_id: string; level_id: string | null; coding_tool_ids: string[]; platform_ids: string[]; learn_by_hand_proficiency_ids: string[]; other_tool_name: string | null; completed_at: Iso | null };
  user_proficiencies: { user_id: string; proficiency_id: string; earned_at: Iso; lesson_id: string | null };
  skill_lessons: { id: string; proficiency_id: string; track_id: string; after_lesson_number: number; lesson: import("@/lib/curriculum/lesson-plan-data").CurriculumLesson };
  criterion_progress: { user_id: string; track_id: string; lesson_id: string; criterion_id: string; ticked_at: Iso | null; report_text: string | null };
  lesson_completions: { user_id: string; track_id: string; lesson_id: string; completed_at: Iso };
  lesson_step_progress: { id: string; user_id: string; plan_id: string; lesson_id: string; step_number: number; step_id: string; completed_at: Iso };

  lesson_plans: { slug: string; title: string; description: string; content: LessonPlanContent; track_id: string | null; updated_at: Iso };
  article: {
    id: number; slug: string; article_name: string; article_description: string | null; article_number: string | null;
    article_content: string | null; article_category: string | null; article_domain: string | null; category_id: string | null;
    product_id: string | null; derived_from_article_id: number | null; body_md: string | null; summary: string | null;
    current_version_id: string | null; proficiency_slugs: string[]; created_at: Iso;
  };
  article_versions: { id: string; article_id: number; number: number; title: string; summary: string; body_md: string; blocks: Block[]; change_summary: string | null; tell_readers: boolean; state: "published" | "superseded"; published_at: Iso; source: string };
  lesson_plan_versions: { id: string; lesson_plan_slug: string; number: number; content: LessonPlanContent; state: "published" | "superseded"; published_at: Iso; source: string };
  article_reads: { user_id: string; article_id: number; version_id: string; read_at: Iso };
  audio_clips: { article_version_id: string; block_id: string; path: string; seconds: number; voice: string };
  lesson_version_seen: { user_id: string; track_id: string; lesson_id: string; version_id: string };

  quizzes: { id: string; lesson_plan_version_id: string; lesson_id: string };
  quiz_questions: { id: string; quiz_id: string; position: number; text: string; choices: QuizChoice[]; correct_choice_id: string; explanation: string; passage_article_id: number | null; passage_block_id: string | null };
  quiz_attempts: { id: string; user_id: string; quiz_id: string; attempt_number: number; answers: Record<string, string>; first_answers: Record<string, string>; first_answer_score: number | null; passed: boolean; missed_question_ids: string[]; started_at: Iso; finished_at: Iso | null };

  highlights: { id: string; user_id: string; article_id: number; version_id: string; block_id: string; end_block_id: string; start_offset: number; end_offset: number; quote: string; detached: boolean; created_at: Iso };
  notes: { id: string; user_id: string; article_id: number; highlight_id: string | null; body: string; created_at: Iso; updated_at: Iso };
  ai_threads: { id: string; user_id: string; article_id: number; kind: "ask" | "chat"; highlight_id: string | null; quote: string | null; created_at: Iso };
  ai_messages: { id: string; thread_id: string; role: "user" | "assistant"; content: string; model: string | null; tokens_in: number | null; tokens_out: number | null; throttled: boolean; question_type: string | null; created_at: Iso };
  ai_usage_events: { id: string; user_id: string | null; purpose: string; model: string; tokens_in: number; tokens_out: number; cost_microusd: number | null; project_id: string | null; pending: boolean; at: Iso };
  reader_events: { id: string; user_id: string; article_id: number; version_id: string | null; block_id: string | null; event: ReaderEventName; details: Record<string, unknown>; at: Iso };
  listen_positions: { user_id: string; article_id: number; version_id: string; block_id: string; seconds: number; updated_at: Iso };

  guides: { id: string; name: string; service: string; watched_urls: string[]; screenshots: string[]; status: "unchecked" | "current" | "changed" | "couldnt_check"; last_checked_at: Iso | null };
  guide_snapshots: { id: string; guide_id: string; url: string; text_hash: string; text: string; taken_at: Iso; is_baseline: boolean };
  video_slots: { id: string; title: string; placement: "dashboard" | "lesson"; lesson_id: string | null; video_url: string | null };
  ab_tests: { id: string; article_id: number; version_a_id: string; version_b_id: string; started_at: Iso; ended_at: Iso | null; winner: "A" | "B" | null };
  review_comments: { id: string; batch_id: string; item_id: string | null; scope: "line" | "item" | "batch"; block_id: string | null; quote: string | null; audio_seconds: number | null; exceptions: string[]; body: string; round_created: number; round_resolved: number | null; created_at: Iso };

  content_batches: { id: string; track_id: string | null; status: "pending" | "generating" | "ready_for_review" | "approved" | "rejected" | "published" | "failed"; topic_brief: string; created_by: string | null; source: "alex_text" | "new_course" | "idea" | "edit"; level_id: string | null; idea_project_id: string | null; round: number; created_at: Iso };
  content_batch_items: { id: string; batch_id: string; item_type: ItemType; draft_content: Record<string, unknown>; review_status: "pending" | "approved" | "rejected"; reviewer_feedback: string | null; position: number; state: ContentState; target: Record<string, unknown>; previous_content: Record<string, unknown> | null; published_version_id: string | null; created_at: Iso };
  content_queue_items: { id: string; queue_type: "new_topic" | "update_needed"; article_id: number | null; topic_id: string | null; guide_id: string | null; url: string | null; reason: string; status: "open" | "in_progress" | "resolved" | "dismissed"; created_at: Iso };

  idea_projects: { id: string; user_id: string; level_id: string | null; description: string; suggested_tier_id: string | null; tier_id: string | null; offering: "generation" | "guided" | null; guided_mode: "one_on_one" | "cohort" | null; shared: boolean; state: IdeaState; brief: string | null; intake_cost_microusd: number; quoted_price_cents: number | null; quoted_course_count: number | null; failure_reason: string | null; ready_seen_at: Iso | null; created_at: Iso; updated_at: Iso };
  idea_messages: { id: string; project_id: string; role: "user" | "assistant"; content: string; tokens: number; created_at: Iso };
  idea_courses: { project_id: string; position: number; track_id: string | null; bought: boolean };
};

export type ReaderEventName =
  | "article_opened" | "read_marked" | "highlight_created" | "highlight_deleted" | "note_created" | "note_edited"
  | "note_deleted" | "ask_sent" | "chat_sent" | "listen_started" | "listen_paused" | "listen_completed"
  | "refresher_opened" | "passage_link_opened" | "changed_summary_seen";

export type TableName = keyof Tables;
export type Row<T extends TableName> = Tables[T];
