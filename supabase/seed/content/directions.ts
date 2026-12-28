import { STAND_IN } from "../ids";

const DETAILED = new Set(["lesson-01-s1", "lesson-01-s3", "lesson-02-s2", "lesson-03-s1", "lesson-06-s3"]);
const GIT_STEPS = new Set(["lesson-01-s1", "lesson-06-s3", "lesson-07-s1"]);

/** Every step has a default. Where Alex's text gives Cursor directions they are copied, not moved. */
export function directionsFor(stepId: string, content: string): Record<string, string> {
  const out: Record<string, string> = { default: `${STAND_IN}: follow this step in your coding tool.` };
  const cursor = content.split(/(?<=[.!?])\s+/).filter((s) => /cursor/i.test(s)).join(" ");
  if (cursor) out.cursor = cursor;
  if (DETAILED.has(stepId)) {
    out.cursor ??= `${STAND_IN}: open the Cursor chat panel and paste the prompt.`;
    out["claude-code"] = `${STAND_IN}: run claude in your project folder and paste the prompt.`;
  }
  return out;
}

export function terminalWayFor(stepId: string) {
  return GIT_STEPS.has(stepId)
    ? { skill: "first-pull-request", text: `${STAND_IN}: in your project folder, run git add . then git commit -m "Describe the change" and git push.` }
    : null;
}
