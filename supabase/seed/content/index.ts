import { addDays } from "@/lib/clock";
import type { MemoryData } from "@/lib/db/memory-store";
import type { Row } from "@/lib/db/types";
import { assignBlockIds } from "@/lib/reader/block-ids";
import { blockPlainText, parseBlocks } from "@/lib/reader/blocks";
import { clipSeconds } from "@/lib/services/speech/length";
import { STAND_IN, uid } from "../ids";
import { lessonArticles, writtenArticles, type SeedArticle } from "./articles";
import * as lists from "./lists";
import { followUp, movieApp, skillLesson } from "./movie-app";
import { quizFor } from "./quizzes";

export const TRACKS = { movie: uid("track-movie"), followUp: uid("track-follow-up") };
export const PLAN_VERSIONS = { movie: uid("plan-movie-v1"), followUp: uid("plan-follow-up-v1") };

export function buildContent(now: Date): MemoryData {
  const at = (days: number) => addDays(now, days).toISOString();
  const seedArticles: SeedArticle[] = [...lessonArticles(movieApp), ...writtenArticles];
  const idOf = new Map(seedArticles.map((a, i) => [a.slug, i + 1]));
  const article: Row<"article">[] = [];
  const article_versions: Row<"article_versions">[] = [];
  const audio_clips: Row<"audio_clips">[] = [];

  for (const a of seedArticles) {
    const id = idOf.get(a.slug)!;
    let blocks: Row<"article_versions">["blocks"] = [];
    let currentId = "";
    a.versions.forEach((v, i) => {
      blocks = assignBlockIds(parseBlocks(v.body), blocks);
      currentId = uid(`article-${a.slug}-v${i + 1}`);
      const latest = i === a.versions.length - 1;
      article_versions.push({
        id: currentId, article_id: id, number: i + 1, title: a.title, summary: a.summary, body_md: v.body, blocks,
        change_summary: v.change ?? null, tell_readers: Boolean(v.change), state: latest ? "published" : "superseded",
        published_at: at(-60 + i * 30), source: "seed",
      });
      for (const block of blocks) {
        audio_clips.push({ article_version_id: currentId, block_id: block.id, path: `placeholder/${currentId}/${block.id}.wav`, seconds: clipSeconds(blockPlainText(block)), voice: "stand-in" });
      }
    });
    article.push({
      id, slug: a.slug, article_name: a.title, article_description: a.summary, article_number: a.slug,
      article_content: null, article_category: a.category, article_domain: a.domain, category_id: null,
      product_id: a.platform ? uid(`product-${a.platform}`) : null,
      derived_from_article_id: a.derivedFrom ? idOf.get(a.derivedFrom)! : null,
      body_md: a.versions.at(-1)!.body, summary: a.summary, current_version_id: currentId,
      proficiency_slugs: a.proficiencies ?? [], created_at: at(-60),
    });
  }

  const passage = (slug: string) => {
    const id = idOf.get(slug);
    const block = id && article_versions.filter((v) => v.article_id === id).at(-1)?.blocks.find((b) => b.type === "paragraph" && !b.product);
    return id && block ? { articleId: id, block } : null;
  };
  const movieQuiz = quizFor(movieApp, PLAN_VERSIONS.movie, passage);
  const followQuiz = quizFor(followUp, PLAN_VERSIONS.followUp, passage);

  const track = (over: Partial<Row<"tracks">> & Pick<Row<"tracks">, "id" | "slug" | "title" | "level_id">): Row<"tracks"> => ({
    description: "", summary: "", is_published: true, access_duration_days: 42, app_name: "", kind: "starter", owner_user_id: null,
    shared: true, price_cents: 0, ends_live: false, starter_repo_url: null, published_version_id: null, created_at: at(-60), updated_at: at(-60), ...over,
  });

  return {
    ...{ levels: lists.levels, products: lists.products, proficiencies: lists.proficiencies, question_types: lists.questionTypes, size_tiers: lists.sizeTiers, admin_texts: lists.adminTexts, video_slots: lists.videoSlots },
    article,
    article_versions,
    audio_clips,
    tracks: [
      track({ id: TRACKS.movie, slug: "movie-tracker", title: "Movie App", app_name: "Movie App", level_id: lists.levels[0].id, summary: "Build a movie tracking app from scratch.", description: movieApp.description, ends_live: false, starter_repo_url: "https://github.com/abenson07/movie-app-starter", published_version_id: PLAN_VERSIONS.movie }),
      track({ id: TRACKS.followUp, slug: "follow-up", title: `${STAND_IN}: Follow-up app`, app_name: "Follow-up app", level_id: lists.levels[1].id, summary: followUp.description, description: followUp.description, published_version_id: PLAN_VERSIONS.followUp }),
    ],
    lesson_plans: [
      { slug: "movie-tracker", title: movieApp.title, description: movieApp.description, content: movieApp, track_id: TRACKS.movie, updated_at: at(-60) },
      { slug: "follow-up", title: followUp.title, description: followUp.description, content: followUp, track_id: TRACKS.followUp, updated_at: at(-60) },
    ],
    lesson_plan_versions: [
      { id: PLAN_VERSIONS.movie, lesson_plan_slug: "movie-tracker", number: 1, content: movieApp, state: "published", published_at: at(-60), source: "seed" },
      { id: PLAN_VERSIONS.followUp, lesson_plan_slug: "follow-up", number: 1, content: followUp, state: "published", published_at: at(-60), source: "seed" },
    ],
    quizzes: [...movieQuiz.quizzes, ...followQuiz.quizzes],
    quiz_questions: [...movieQuiz.questions, ...followQuiz.questions],
    skill_lessons: [{ id: uid("skill-git"), proficiency_id: uid("prof-first-pull-request"), track_id: TRACKS.movie, after_lesson_number: 5, lesson: skillLesson }],
    guides: [{ id: uid("guide-supabase"), name: "Create a Supabase project", service: "Supabase", watched_urls: [lists.GUIDE_URL], screenshots: [], status: "current", last_checked_at: at(-3) }],
    guide_snapshots: [{ id: uid("snap-supabase"), guide_id: uid("guide-supabase"), url: lists.GUIDE_URL, text_hash: "seed", text: lists.GUIDE_TEXT, taken_at: at(-3), is_baseline: true }],
  };
}
