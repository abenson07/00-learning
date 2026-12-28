/** Numbers for Alex. Reads highlight counts and question text, never highlight or note text. */
import { findOne, type Store } from "@/lib/db/store";

const MINUTE = 60_000;

/** Time on a lesson: the gaps between actions that are under five minutes. */
export function activeMinutes(times: string[]): number {
  const sorted = times.map((t) => new Date(t).getTime()).sort((a, b) => a - b);
  let total = 0;
  for (let i = 1; i < sorted.length; i++) {
    const gap = sorted[i] - sorted[i - 1];
    if (gap < 5 * MINUTE) total += gap;
  }
  return Math.round(total / MINUTE);
}

export function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export async function courseAnalytics(store: Store, slug: string) {
  const track = await findOne(store, "tracks", { slug });
  const version = track?.published_version_id ? await findOne(store, "lesson_plan_versions", { id: track.published_version_id }) : null;
  if (!track || !version) return null;
  const [enrollments, completions, ticks, quizzes] = await Promise.all([
    store.find("track_enrollments", { where: { track_id: track.id } }),
    store.find("lesson_completions", { where: { track_id: track.id } }),
    store.find("lesson_step_progress"),
    store.find("quizzes", { where: { lesson_plan_version_id: version.id } }),
  ]);
  const enrolled = new Set(enrollments.map((e) => e.user_id));
  const lessons = version.content.lessons.map((lesson) => {
    const mine = ticks.filter((t) => t.lesson_id === lesson.id && enrolled.has(t.user_id));
    const byUser = new Map<string, typeof mine>();
    mine.forEach((t) => byUser.set(t.user_id, [...(byUser.get(t.user_id) ?? []), t]));
    const slow = lesson.steps.map((step) => {
      const gaps = [...byUser.values()].flatMap((rows) => {
        const sorted = [...rows].sort((a, b) => a.completed_at.localeCompare(b.completed_at));
        const i = sorted.findIndex((r) => r.step_id === step.id);
        return i > 0 ? [(new Date(sorted[i].completed_at).getTime() - new Date(sorted[i - 1].completed_at).getTime()) / MINUTE] : [];
      });
      return { title: step.title, number: step.number, minutes: median(gaps.filter((g) => g < 60)) };
    });
    return {
      id: lesson.id, number: lesson.number, title: lesson.title,
      started: byUser.size, finished: completions.filter((c) => c.lesson_id === lesson.id).length,
      slowest: slow.filter((s) => s.minutes !== null).sort((a, b) => b.minutes! - a.minutes!)[0] ?? null,
    };
  });
  const questions = await store.find("quiz_questions", { where: { quiz_id: quizzes.map((q) => q.id) } });
  const attempts = await store.find("quiz_attempts", { where: { quiz_id: quizzes.map((q) => q.id) } });
  const missed = questions
    .map((q) => ({ text: q.text, missed: attempts.filter((a) => a.missed_question_ids.includes(q.id)).length }))
    .filter((q) => q.missed)
    .sort((a, b) => b.missed - a.missed)
    .slice(0, 5);
  return { title: track.title, enrolled: enrolled.size, lessons, missed };
}

export async function articleAnalytics(store: Store, articleId: number) {
  const [events, reads, highlights, threads] = await Promise.all([
    store.find("reader_events", { where: { article_id: articleId } }),
    store.find("article_reads", { where: { article_id: articleId } }),
    store.find("highlights", { where: { article_id: articleId } }),
    store.find("ai_threads", { where: { article_id: articleId } }),
  ]);
  const messages = threads.length ? await store.find("ai_messages", { where: { thread_id: threads.map((t) => t.id), role: "user" } }) : [];
  const readers = new Set(events.filter((e) => e.event === "article_opened").map((e) => e.user_id));
  const listeners = new Set(events.filter((e) => e.event === "listen_started").map((e) => e.user_id));
  const finished = new Set(events.filter((e) => e.event === "listen_completed").map((e) => e.user_id));
  return {
    readers: readers.size,
    read: reads.length,
    listenCompletion: listeners.size ? Math.round((finished.size / listeners.size) * 100) : null,
    highlights: highlights.length,
    questions: messages.map((m) => ({ content: m.content, type: m.question_type })),
    perReader: readers.size ? Math.round((messages.length / readers.size) * 10) / 10 : null,
  };
}

export async function learnerProfile(store: Store, userId: string) {
  const profile = await findOne(store, "profiles", { id: userId });
  if (!profile) return null;
  const mine = { user_id: userId };
  const [enrollments, tracks, completions, ticks, attempts, quizzes, setup, products, purchases, usage, criteria, threads] = await Promise.all([
    store.find("track_enrollments", { where: mine }), store.find("tracks"), store.find("lesson_completions", { where: mine }),
    store.find("lesson_step_progress", { where: mine }), store.find("quiz_attempts", { where: mine }), store.find("quizzes"),
    findOne(store, "learner_setup", mine), store.find("products"), store.find("purchases", { where: mine }),
    store.find("ai_usage_events", { where: mine }), store.find("criterion_progress", { where: mine }), store.find("ai_threads", { where: mine }),
  ]);
  const questions = threads.length ? await store.find("ai_messages", { where: { thread_id: threads.map((t) => t.id), role: "user" } }) : [];
  const lessonIds = [...new Set(ticks.map((t) => t.lesson_id))].sort();
  return {
    profile,
    courses: enrollments.map((e) => ({ enrollment: e, title: tracks.find((t) => t.id === e.track_id)?.title ?? "", slug: tracks.find((t) => t.id === e.track_id)?.slug ?? "", finished: completions.filter((c) => c.track_id === e.track_id).length })),
    lessons: lessonIds.map((id) => ({ id, minutes: activeMinutes(ticks.filter((t) => t.lesson_id === id).map((t) => t.completed_at)) })),
    quizzes: attempts.filter((a) => a.finished_at).map((a) => ({ lesson: quizzes.find((q) => q.id === a.quiz_id)?.lesson_id ?? "", attempt: a.attempt_number, score: a.first_answer_score, passed: a.passed })),
    setup: (setup ? [...setup.coding_tool_ids, ...setup.platform_ids] : []).map((id) => products.find((p) => p.id === id)?.name).filter(Boolean),
    purchases,
    aiCostMicro: usage.reduce((n, u) => n + (u.cost_microusd ?? 0), 0),
    questions: questions.map((q) => q.content),
    reports: criteria.filter((c) => c.report_text).map((c) => ({ criterion: c.criterion_id, text: c.report_text! })),
  };
}

export async function aiSpend(store: Store) {
  const events = await store.find("ai_usage_events");
  const groups = new Map<string, { purpose: string; model: string; day: string; tokens: number; costMicro: number; unknown: number; calls: number }>();
  for (const e of events) {
    const day = e.at.slice(0, 10);
    const key = `${e.purpose}|${e.model}|${day}`;
    const g = groups.get(key) ?? { purpose: e.purpose, model: e.model, day, tokens: 0, costMicro: 0, unknown: 0, calls: 0 };
    g.tokens += e.tokens_in + e.tokens_out;
    g.calls += 1;
    if (e.cost_microusd === null) g.unknown += 1;
    else g.costMicro += e.cost_microusd;
    groups.set(key, g);
  }
  const rows = [...groups.values()].sort((a, b) => b.day.localeCompare(a.day));
  const sum = (filter: (purpose: string) => boolean) => rows.filter((r) => filter(r.purpose)).reduce((n, r) => n + r.costMicro, 0);
  return { rows, totalMicro: sum(() => true), intakeMicro: sum((p) => p === "intake"), unknownCalls: rows.reduce((n, r) => n + r.unknown, 0) };
}
