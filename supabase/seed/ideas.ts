import { addDays } from "@/lib/clock";
import type { MemoryData } from "@/lib/db/memory-store";
import type { IdeaState, Row } from "@/lib/db/types";
import { STAND_IN, uid } from "./ids";
import { levels, sizeTiers } from "./content/lists";
import { personaId } from "./learners";

export function buildIdeas(now: Date): MemoryData {
  const at = (days: number) => addDays(now, days).toISOString();
  const states: IdeaState[] = ["describing", "awaiting_quote", "awaiting_payment", "intake", "generating", "in_review", "revising", "failed", "ready"];
  const idea_projects: Row<"idea_projects">[] = states.map((state, i) => {
    const paid = !["describing", "awaiting_quote", "awaiting_payment"].includes(state);
    const custom = state === "awaiting_quote";
    return {
      id: uid(`idea-${state}`), user_id: personaId(`learner-${i + 1}`), level_id: levels[0].id,
      description: `${STAND_IN}: an app idea for tracking a ${["plant", "recipe", "record", "bike ride", "book", "tool", "gig", "garden", "studio"][i]} collection.`,
      suggested_tier_id: sizeTiers[custom ? 2 : i % 2].id, tier_id: state === "describing" ? null : sizeTiers[custom ? 2 : i % 2].id,
      offering: paid ? (i === 3 ? "guided" : "generation") : null, guided_mode: paid && i === 3 ? "one_on_one" : null,
      shared: i !== 4, state, brief: paid && state !== "intake" ? `${STAND_IN}: the approved brief.` : null,
      intake_cost_microusd: paid ? 9_000 + i * 700 : 0, quoted_price_cents: null, quoted_course_count: null,
      failure_reason: state === "failed" ? `${STAND_IN}: the model returned a course that did not match the format.` : null,
      ready_seen_at: null, created_at: at(-12 + i), updated_at: at(-6 + i / 2),
    };
  });
  return {
    idea_projects,
    idea_messages: [
      { id: uid("idea-msg-1"), project_id: uid("idea-intake"), role: "assistant", content: `${STAND_IN}: who will use this app, and what is the first thing they do?`, tokens: 40, created_at: at(-1) },
    ],
    idea_courses: idea_projects.filter((p) => p.offering).map((p) => ({ project_id: p.id, position: 1, track_id: null, bought: true })),
    email_outbox: [{ id: uid("email-guided"), to: "alex@example.com", subject: "Guided request (one-on-one)", body: `${STAND_IN}: a learner asked for guided time.`, sent_at: at(-4) }],
    user_flags: idea_projects.filter((p) => p.offering).flatMap((p) => [
      { id: uid(`idea-flag-${p.id}`), user_id: p.user_id, key: `idea:${p.id}`, value: true, source: "purchase" as const, expires_at: null, set_by: null, set_at: p.created_at },
      ...(p.shared ? [] : [{ id: uid(`ex-flag-${p.id}`), user_id: p.user_id, key: `exclusive:${p.id}`, value: true, source: "purchase" as const, expires_at: null, set_by: null, set_at: p.created_at }]),
    ]),
    content_batches: [{
      id: uid("batch-demo"), track_id: uid("track-movie"), status: "ready_for_review", topic_brief: `${STAND_IN}: explain what a pull request is to a junior designer.`,
      created_by: personaId("admin"), source: "alex_text", level_id: null, idea_project_id: null, round: 1, created_at: at(-1),
    }],
    content_batch_items: [{
      id: uid("batch-item-demo"), batch_id: uid("batch-demo"), item_type: "article",
      draft_content: { title: `${STAND_IN}: What a pull request is`, summary: `${STAND_IN}: asking for your change to be reviewed.`, body_md: `${STAND_IN}: a pull request asks to merge your work.\n\n${STAND_IN}: someone reads it before it lands.`, category: "GIT" },
      review_status: "pending", reviewer_feedback: null, position: 1, state: "in_review", target: {}, previous_content: null, published_version_id: null, created_at: at(-1),
    }],
    content_queue_items: [{ id: uid("queue-demo"), queue_type: "new_topic", article_id: null, topic_id: null, guide_id: null, url: null, reason: `${STAND_IN}: learners keep asking about pull requests.`, status: "open", created_at: at(-2) }],
  };
}
