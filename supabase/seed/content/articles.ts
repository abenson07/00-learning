import type { LessonPlanContent } from "@/lib/curriculum/lesson-plan-data";
import { STAND_IN } from "../ids";

export type SeedArticle = {
  slug: string;
  title: string;
  summary: string;
  category: string;
  domain: string;
  /** Oldest first. A version with a change note tells past readers. */
  versions: { body: string; change?: string }[];
  platform?: string;
  derivedFrom?: string;
  proficiencies?: string[];
};

const standInBody = (title: string, reason: string) =>
  [
    `${STAND_IN}: this article will explain ${title}.`,
    `## Why it matters`,
    `${STAND_IN}: ${reason}`,
    `${STAND_IN}: the main idea in plain words, with one small example you can try with your coding agent.`,
    `- ${STAND_IN}: first thing to remember about ${title}\n- ${STAND_IN}: second thing to remember`,
  ].join("\n\n");

const platformBlocks = (title: string) =>
  `\n\n<!--product:supabase-->\n${STAND_IN}: on Supabase, ${title} looks like this.\n<!--/product-->\n\n<!--product:firebase-->\n${STAND_IN}: on Firebase, ${title} looks like this.\n<!--/product-->`;

const PROFICIENCY_TAGS: Record<string, string[]> = {
  "COMP-101": ["pages-that-connect"],
  "DATA-104": ["real-database"],
};

export function lessonArticles(plan: LessonPlanContent): SeedArticle[] {
  const seen = new Map<string, { title: string | null; reason: string }>();
  for (const lesson of plan.lessons) {
    for (const r of lesson.foundational_reading) seen.set(r.article_id, { title: r.title, reason: seen.get(r.article_id)?.reason ?? r.reason });
    for (const step of lesson.steps) {
      for (const a of step.inline_articles) if (!seen.has(a.article_id)) seen.set(a.article_id, { title: null, reason: a.note });
    }
  }
  return [...seen].map(([slug, { title, reason }]) => {
    const name = title ?? `${STAND_IN}: ${slug}`;
    const blocks = slug === "DATA-103" || slug === "SUPA-101" ? platformBlocks(name) : "";
    return {
      slug,
      title: name,
      summary: `${STAND_IN}: a one line summary of ${name}.`,
      category: slug.split("-")[0],
      domain: slug.startsWith("PROMPT") || slug.startsWith("CURSOR") || slug.startsWith("MIND") ? "AI & Development" : "App & Development",
      versions: [{ body: standInBody(name, reason) + blocks }],
      proficiencies: PROFICIENCY_TAGS[slug],
    };
  });
}

const simple = (slug: string, title: string, category: string, body: string): SeedArticle => ({
  slug,
  title,
  summary: body.split(". ")[0].replace(/`/g, "") + ".",
  category,
  domain: "App & Development",
  versions: [{ body }],
});

/** Text that already existed: three seed articles from the first build and five prototype lessons. */
export const writtenArticles: SeedArticle[] = [
  {
    slug: "postgres-concepts",
    title: "Postgres concepts for builders",
    summary: "Rows, tables and basic SQL.",
    category: "databases",
    domain: "App & Development",
    versions: [
      { body: "Postgres is a relational database. This lesson covers rows, tables, and basic SQL." },
      {
        body: "Postgres is a relational database. This lesson covers rows, tables, basic SQL, and why ACID transactions matter for real apps.",
        change: "We added coverage of ACID transactions (atomicity, consistency, isolation, durability).",
      },
    ],
  },
  simple("js-basics-agents", "JavaScript basics for agent tooling", "prompting", "JavaScript runs in the browser and on the server. Variables, functions, and async patterns matter for agent tooling."),
  simple("build-a-product-bridge", "Build a product: agents + persistence", "prompting", "Building a product means connecting UI, APIs, and persistence. You will apply both agent workflows and database design."),
  simple("intro-functions", "Introduction to JavaScript Functions", "javascript", "Functions are reusable blocks of code that let you organize logic into named units. You can call a function as many times as needed to avoid repeating yourself and keep code easier to maintain.\n\nThere are several ways to define functions in JavaScript, including function declarations, function expressions, and methods on objects. Each style is useful in different situations.\n\nArrow functions provide a concise syntax and lexical `this` behavior, which can simplify callback-heavy code. They are common in modern JavaScript, especially in React applications."),
  simple("js-arrays-map-filter-reduce", "Array Transformations with map, filter, and reduce", "javascript", "Array helpers make data transformations expressive and easy to read. Use `map` to transform each element, `filter` to keep matching items, and `reduce` to build a single result.\n\nComposing these methods encourages immutable, predictable logic. It also makes unit testing easier because each step has a clear input and output."),
  simple("react-state-and-effects", "Managing State and Effects in React", "frontend", "React state stores data that drives your UI. Keep state close to where it is used, and derive values when possible instead of duplicating information.\n\n`useEffect` is for synchronizing with external systems such as APIs, timers, and subscriptions. Prefer clear dependencies and cleanup to avoid stale behavior."),
  simple("api-error-handling-patterns", "API Error Handling Patterns", "backend", "Good APIs return consistent error formats with actionable messages. This helps frontend clients present useful feedback to users and simplifies debugging.\n\nUse typed error classes and centralized middleware to translate internal failures into stable HTTP responses."),
  simple("database-indexing-basics", "Database Indexing Basics", "backend", "Indexes speed up lookups by helping the database locate rows efficiently. Add indexes for columns used in filters, joins, and sort clauses that appear frequently.\n\nEach index has a write cost, so choose them intentionally and verify impact with query plans."),
  {
    slug: "DATA-103-firebase",
    title: `${STAND_IN}: databases on Firebase`,
    summary: `${STAND_IN}: the Firebase way of the database article.`,
    category: "DATA",
    domain: "App & Development",
    platform: "firebase",
    derivedFrom: "DATA-103",
    versions: [{ body: `${STAND_IN}: how the ideas in the database article work on Firebase.` }],
  },
];
