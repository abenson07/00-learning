import { addDays } from "@/lib/clock";
import type { MemoryData } from "@/lib/db/memory-store";
import type { Row } from "@/lib/db/types";
import type { CurriculumLesson } from "@/lib/curriculum/lesson-plan-data";
import { STAND_IN, uid } from "./ids";
import { levels, products, proficiencies } from "./content/lists";
import { followUp, movieApp } from "./content/movie-app";
import { PLAN_VERSIONS, TRACKS } from "./content";

export type Persona = { id: string; key: string; name: string; hint: string };

/** The people the demo switcher offers. */
export const PERSONAS: Persona[] = [
  { key: "admin", name: "Alex (admin)", hint: "The admin screens" },
  { key: "fresh", name: "Frankie", hint: "Just signed up, no setup" },
  { key: "new", name: "Noor", hint: "Set up, no course yet" },
  { key: "midway", name: "Mina", hint: "On lesson 3" },
  { key: "byhand", name: "Hal", hint: "Several tools, learning Git by hand" },
  { key: "completed", name: "Cass", hint: "Finished the course" },
  { key: "lapsed", name: "Lee", hint: "Access ran out" },
  { key: "expiring", name: "Eli", hint: "3 days left" },
  { key: "two", name: "Tam", hint: "Two courses, one not started" },
  { key: "sequence", name: "Sol", hint: "Idea courses in order" },
  { key: "throttled", name: "Theo", hint: "Over the AI usage cap" },
].map((p) => ({ ...p, id: uid(`user-${p.key}`) }));

export const personaId = (key: string) => uid(`user-${key}`);

type State = {
  key: string;
  name: string;
  /** Movie App lessons completed, or null for no enrollment. */
  done: number | null;
  startedDaysAgo?: number;
  lastSeenDaysAgo?: number;
};

const movie = movieApp.lessons;

export function buildLearners(now: Date, questions: Row<"quiz_questions">[], quizzes: Row<"quizzes">[]): MemoryData {
  const at = (days: number) => addDays(now, days).toISOString();
  const out = {
    profiles: [] as Row<"profiles">[],
    learner_setup: [] as Row<"learner_setup">[],
    track_enrollments: [] as Row<"track_enrollments">[],
    purchases: [] as Row<"purchases">[],
    user_flags: [] as Row<"user_flags">[],
    lesson_step_progress: [] as Row<"lesson_step_progress">[],
    criterion_progress: [] as Row<"criterion_progress">[],
    lesson_completions: [] as Row<"lesson_completions">[],
    quiz_attempts: [] as Row<"quiz_attempts">[],
    user_proficiencies: [] as Row<"user_proficiencies">[],
    lesson_version_seen: [] as Row<"lesson_version_seen">[],
  };

  const states: State[] = [
    { key: "new", name: "Noor New", done: null },
    { key: "midway", name: "Mina Midway", done: 2, startedDaysAgo: 8, lastSeenDaysAgo: 0 },
    { key: "byhand", name: "Hal Byhand", done: 5, startedDaysAgo: 12, lastSeenDaysAgo: 1 },
    { key: "completed", name: "Cass Completed", done: 7, startedDaysAgo: 20, lastSeenDaysAgo: 2 },
    { key: "lapsed", name: "Lee Lapsed", done: 3, startedDaysAgo: 55, lastSeenDaysAgo: 20 },
    { key: "expiring", name: "Eli Expiring", done: 4, startedDaysAgo: 39, lastSeenDaysAgo: 7 },
    { key: "two", name: "Tam Two", done: 1, startedDaysAgo: 14, lastSeenDaysAgo: 0 },
    { key: "sequence", name: "Sol Sequence", done: null },
    { key: "throttled", name: "Theo Throttled", done: 2, startedDaysAgo: 5, lastSeenDaysAgo: 0 },
    // A spread across the course, so lists, analytics and A/B tests have something to show.
    ...Array.from({ length: 62 }, (_, i) => ({
      key: `learner-${i + 1}`,
      name: `Learner ${String(i + 1).padStart(2, "0")}`,
      done: i % 8,
      startedDaysAgo: 3 + (i % 30),
      lastSeenDaysAgo: i % 11,
    })),
  ];

  const person = (id: string, email: string, name: string, role: "learner" | "admin", seen: number | null) =>
    out.profiles.push({ id, role, email, display_name: name, selected_product_id: null, last_seen_at: seen === null ? null : at(-seen), created_at: at(-60) });
  person(personaId("admin"), "admin@example.com", "Alex (admin)", "admin", 0);
  person(personaId("fresh"), "fresh@example.com", "Frankie Fresh", "learner", 0);

  const toolIds = (slugs: string[]) => slugs.map((s) => products.find((p) => p.slug === s)!.id);

  const enroll = (userId: string, key: string, trackId: string, slug: string, over: Partial<Row<"track_enrollments">>, startedDaysAgo: number | null) => {
    const purchaseId = uid(`purchase-${key}-${slug}`);
    const bought = (startedDaysAgo ?? 3) + 1;
    out.purchases.push({ id: purchaseId, user_id: userId, items: [slug], price_cents: 0, discount_percent: 0, offering: null, receipt_id: `fake-${purchaseId.slice(0, 8)}`, idempotency_key: purchaseId, created_at: at(-bought) });
    const started = startedDaysAgo === null ? null : at(-startedDaysAgo);
    const expires = startedDaysAgo === null ? null : at(42 - startedDaysAgo);
    out.track_enrollments.push({
      id: uid(`enroll-${key}-${slug}`), user_id: userId, track_id: trackId, status: startedDaysAgo === null ? "unstarted" : "active",
      enrolled_at: at(-bought), expires_at: expires, started_at: started, completed_at: null, source: "purchase", purchase_id: purchaseId,
      sequence_group: null, sequence_position: null, access_days_override: null, ...over,
    });
    out.user_flags.push({ id: uid(`flag-${key}-${slug}`), user_id: userId, key: `course:${slug}`, value: true, source: "purchase", expires_at: expires, set_by: null, set_at: at(-bought) });
  };

  const finish = (userId: string, key: string, lesson: CurriculumLesson, index: number, startedDaysAgo: number) => {
    const day = -startedDaysAgo + Math.min(index, startedDaysAgo);
    for (const step of lesson.steps) {
      out.lesson_step_progress.push({ id: uid(`sp-${key}-${step.id}`), user_id: userId, plan_id: movieApp.id, lesson_id: lesson.id, step_number: step.number, step_id: step.id!, completed_at: new Date(new Date(at(day)).getTime() + step.number * (60 + ((index * 37 + step.number * 53) % 200)) * 1000).toISOString() });
    }
    for (const c of lesson.acceptance_criteria) {
      out.criterion_progress.push({ user_id: userId, track_id: TRACKS.movie, lesson_id: lesson.id, criterion_id: c.id, ticked_at: at(day), report_text: c.kind === "report_back" ? "movies (id uuid, title text, year int, poster_color text)" : null });
    }
    out.lesson_completions.push({ user_id: userId, track_id: TRACKS.movie, lesson_id: lesson.id, completed_at: at(day) });
    out.lesson_version_seen.push({ user_id: userId, track_id: TRACKS.movie, lesson_id: lesson.id, version_id: PLAN_VERSIONS.movie });
    for (const slug of lesson.proficiencies ?? []) {
      out.user_proficiencies.push({ user_id: userId, proficiency_id: proficiencies.find((p) => p.slug === slug)!.id, earned_at: at(day), lesson_id: lesson.id });
    }
    const quiz = quizzes.find((q) => q.lesson_plan_version_id === PLAN_VERSIONS.movie && q.lesson_id === lesson.id)!;
    const list = questions.filter((q) => q.quiz_id === quiz.id);
    const seed = Number(uid(`${key}-${lesson.id}`).slice(0, 4).replace(/[a-f]/g, "1"));
    const tries = seed % 4 === 0 ? 2 : 1;
    for (let n = 1; n <= tries; n++) {
      const missed = n < tries ? list.slice(0, 2) : seed % 3 === 0 ? [list[seed % list.length]] : [];
      const answers = Object.fromEntries(list.map((q) => [q.id, missed.includes(q) ? "b" : "a"]));
      const score = Math.round(((list.length - missed.length) / list.length) * 100);
      out.quiz_attempts.push({ id: uid(`qa-${key}-${lesson.id}-${n}`), user_id: userId, quiz_id: quiz.id, attempt_number: n, answers, first_answers: answers, first_answer_score: score, passed: n === tries, missed_question_ids: missed.map((q) => q.id), started_at: at(day), finished_at: at(day) });
    }
  };

  states.forEach((s, i) => {
    const id = personaId(s.key);
    person(id, `${s.key}@example.com`, s.name, "learner", s.lastSeenDaysAgo ?? 0);
    const byHand = s.key === "byhand";
    out.learner_setup.push({
      user_id: id, level_id: levels[0].id,
      coding_tool_ids: toolIds(byHand ? ["claude-code", "cursor"] : [i % 2 ? "cursor" : "claude-code"]),
      platform_ids: toolIds(i % 5 === 4 ? ["firebase"] : ["supabase", "vercel"]),
      learn_by_hand_proficiency_ids: byHand ? [proficiencies.find((p) => p.learnable_by_hand)!.id] : [],
      other_tool_name: null, completed_at: at(-60),
    });
    if (s.done === null) return;
    const started = s.startedDaysAgo ?? 7;
    const complete = s.done === movie.length;
    enroll(id, s.key, TRACKS.movie, "movie-tracker", { ...(complete ? { status: "completed", completed_at: at(-2) } : {}), ...(started > 42 ? { status: "lapsed" } : {}) }, started);
    movie.slice(0, s.done).forEach((lesson, n) => finish(id, s.key, lesson, n, started));
    // A few steps ticked in the lesson they are on.
    for (const step of movie[s.done]?.steps.slice(0, 2) ?? []) {
      out.lesson_step_progress.push({ id: uid(`sp-${s.key}-${step.id}`), user_id: id, plan_id: movieApp.id, lesson_id: movie[s.done].id, step_number: step.number, step_id: step.id!, completed_at: at(-(s.lastSeenDaysAgo ?? 0)) });
    }
  });

  enroll(personaId("two"), "two", TRACKS.followUp, "follow-up", {}, null);

  const sequence = uid("sequence-sol");
  enroll(personaId("sequence"), "sequence", TRACKS.movie, "movie-tracker", { sequence_group: sequence, sequence_position: 1 }, 4);
  enroll(personaId("sequence"), "sequence", TRACKS.followUp, "follow-up", { status: "queued", sequence_group: sequence, sequence_position: 2 }, null);

  const manual = (key: string, flag: string, value: boolean, expires: string | null) =>
    out.user_flags.push({ id: uid(`manual-${key}-${flag}`), user_id: personaId(key), key: flag, value, source: "manual", expires_at: expires, set_by: personaId("admin"), set_at: at(-10) });
  manual("midway", "quizPointToPassage", true, at(1));
  manual("completed", "readAhead", true, null);

  void STAND_IN;
  void followUp;
  return out;
}
