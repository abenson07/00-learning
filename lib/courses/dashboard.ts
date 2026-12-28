import type { Course } from "./queries";

/** The active course used most recently, else one waiting to be started. */
export function currentCourse(courses: Course[], lastUse: Map<string, string>): Course | null {
  const used = (c: Course) => lastUse.get(c.track.id) ?? c.enrollment?.started_at ?? "";
  const active = courses.filter((c) => c.state === "active").sort((a, b) => used(b).localeCompare(used(a)));
  return active[0] ?? courses.find((c) => c.state === "unstarted") ?? null;
}

export function nextStep(course: Course, finished: Set<string>, ticked: Set<string>) {
  const lesson = course.lessons.find((l) => !l.optional && !finished.has(l.id)) ?? course.lessons.at(-1);
  if (!lesson) return null;
  return { lesson, step: lesson.steps.find((s) => !ticked.has(s.id!)) ?? null };
}
