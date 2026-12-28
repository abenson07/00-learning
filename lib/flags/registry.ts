export type FlagKind = "toggle" | "variant" | "entitlement";

export type FlagDefinition = {
  key: string;
  kind: FlagKind;
  values: readonly (boolean | string)[];
  default: boolean | string;
  description: string;
  dependsOn: readonly string[];
};

const toggle = (key: string, description: string, dependsOn: string[] = [], on = true): FlagDefinition => ({
  key,
  kind: "toggle",
  values: [true, false],
  default: on,
  description,
  dependsOn,
});

export const FLAGS: readonly FlagDefinition[] = [
  toggle("library", "The Library page"),
  toggle("readAhead", "Reading articles used by later lessons in the active course", ["library"]),
  toggle("highlights", "Highlighting text in an article"),
  toggle("notes", "Notes on a highlight or on an article"),
  toggle("highlightAsk", "Highlight a passage and ask the AI about it", ["highlights"]),
  toggle("articleChat", "Chat with the current article"),
  toggle("listenMode", "Play an article aloud"),
  toggle("notebook", "The My notes page"),
  toggle("changedSinceRead", "The changed-since-you-read-it marker and summary"),
  toggle("lessonQuiz", "The end-of-lesson quiz and the quiz part of the unlock rule"),
  toggle("learnerSetup", "Setup of coding tools, platforms and learn-by-hand skills"),
  toggle("toolDirections", "Directions per coding tool inside steps", ["learnerSetup"]),
  toggle("learnByHand", "Learn-by-hand skills and their terminal-way blocks", ["learnerSetup"]),
  toggle("proficiencies", "Proficiencies earned by finishing lessons, and refresher reading"),
  toggle("badges", "Badges shown for proficiencies", ["proficiencies"]),
  toggle("videoSlots", "Video placeholder slots"),
  toggle("daysLeft", "The days-left countdown"),
  toggle("ideaToPlan", "The idea-to-plan offering and its entry points"),
  toggle("multiCourseBundle", "Buying several courses at once"),
  toggle("aiThrottle", "The reader AI usage cap and throttle"),
  toggle("quizShowAnswer", "Wrong answer: show the correct answer and explanation", [], false),
  toggle("quizPointToPassage", "Wrong answer: link to the passage that answers it", [], false),
  toggle("quizRetryUntilPass", "Wrong answer: retry until right", [], false),
  toggle("abTesting", "A/B testing of article rewrites"),
];

/** Flags whose key carries an id, for example course:movie-app. */
export const FLAG_PATTERNS = [
  { prefix: "course", kind: "entitlement", values: [true, false], default: false, description: "Access to a course" },
  { prefix: "idea", kind: "entitlement", values: [true, false], default: false, description: "An idea-to-plan project" },
  { prefix: "exclusive", kind: "entitlement", values: [true, false], default: false, description: "Non-shared (NDA) project" },
  { prefix: "ab", kind: "variant", values: ["A", "B"], default: "A", description: "Which article version a reader gets" },
] as const;

export function parseFlagKey(key: string): { prefix: string; id: string } | null {
  const i = key.indexOf(":");
  if (i <= 0 || i === key.length - 1) return null;
  return { prefix: key.slice(0, i), id: key.slice(i + 1) };
}

export function getFlagDefinition(key: string): FlagDefinition {
  const fixed = FLAGS.find((f) => f.key === key);
  if (fixed) return fixed;
  const parsed = parseFlagKey(key);
  const pattern = parsed && FLAG_PATTERNS.find((p) => p.prefix === parsed.prefix);
  if (!pattern) throw new Error(`Unknown flag: ${key}`);
  return { key, kind: pattern.kind, values: pattern.values, default: pattern.default, description: pattern.description, dependsOn: [] };
}
