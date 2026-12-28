import { publishCourse } from "@/lib/content/publish";
import { findOne, insertOne, type Store } from "@/lib/db/store";
import type { CurriculumLesson } from "@/lib/curriculum/lesson-plan-data";

/** Tagging what a lesson teaches publishes a new course version, like any other change. */
export async function tagLesson(store: Store, slug: string, lessonId: string, proficiencies: string[], now: Date) {
  const track = await findOne(store, "tracks", { slug });
  const version = track?.published_version_id ? await findOne(store, "lesson_plan_versions", { id: track.published_version_id }) : null;
  if (!version?.content.lessons.some((l) => l.id === lessonId)) throw new Error("No such lesson.");
  const content = structuredClone(version.content);
  content.lessons.find((l) => l.id === lessonId)!.proficiencies = proficiencies;
  await publishCourse(store, slug, content, now, "proficiency tags");
}

export async function addSkillLesson(store: Store, input: { trackId: string; proficiencyId: string; after: number; title: string; body: string }) {
  const proficiency = await findOne(store, "proficiencies", { id: input.proficiencyId });
  if (!proficiency?.learnable_by_hand) throw new Error("Pick a skill that can be learned by hand.");
  if (!input.title.trim() || !input.body.trim() || !Number.isInteger(input.after) || input.after < 0) throw new Error("A skill lesson needs a title, directions and where it goes.");
  const id = `skill-${crypto.randomUUID().slice(0, 8)}`;
  const lesson: CurriculumLesson = {
    id, number: input.after, phase: "Learn by hand", title: input.title.trim(), subtitle: "", estimated_time: "", goal: "", foundational_reading: [],
    steps: [{ number: 1, id: `${id}-1`, title: input.title.trim(), type: "build", type_label: "Build", content: input.body.trim(), commands: [], prompt_guidance: null, example_prompt: null, browser_check: null, inline_articles: [], concept: null }],
    acceptance_criteria: [{ id: `${id}-c`, text: "I did it by hand", kind: "check" }], completion_note: "", proficiencies: [proficiency.slug], optional: true,
  };
  await insertOne(store, "skill_lessons", { proficiency_id: proficiency.id, track_id: input.trackId, after_lesson_number: input.after, lesson });
}
