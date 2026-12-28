import type { LessonStep } from "@/lib/curriculum/lesson-plan-data";

export type Direction = { key: string; label: string; text: string };

export type DirectionInput = {
  step: Pick<LessonStep, "content" | "tool_directions" | "terminal_way">;
  /** The learner's coding tools, in setup order. */
  tools: { slug: string; name: string }[];
  byHandSkills: string[];
  remembered?: string | null;
  flags: { toolDirections: boolean; learnByHand: boolean };
};

/** The directions to offer on a step, and which to show first. */
export function chooseDirections({ step, tools, byHandSkills, remembered, flags }: DirectionInput): { options: Direction[]; selected: string } {
  const fallback = step.tool_directions?.default ?? step.content;
  const options: Direction[] = flags.toolDirections ? tools.map((t) => ({ key: t.slug, label: t.name, text: step.tool_directions?.[t.slug] ?? fallback })) : [];
  if (options.length === 0) options.push({ key: "default", label: "Directions", text: fallback });
  const way = step.terminal_way;
  if (flags.learnByHand && way) options.push({ key: "terminal", label: "Terminal", text: way.text });
  const has = (key?: string | null) => options.some((o) => o.key === key);
  const chosenSkill = way && byHandSkills.includes(way.skill) && has("terminal");
  return { options, selected: has(remembered) ? remembered! : chosenSkill ? "terminal" : options[0].key };
}
