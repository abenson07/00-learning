import { createClient } from "@/lib/supabase/server";
import type { LessonPlanContent } from "@/lib/curriculum/lesson-plan-data";

export type TrackLessonPlan = {
  slug: string;
  content: LessonPlanContent;
};

function isValidLessonPlanContent(content: unknown): content is LessonPlanContent {
  if (!content || typeof content !== "object") return false;
  const c = content as Record<string, unknown>;
  return typeof c.id === "string" && Array.isArray(c.lessons) && c.lessons.length > 0;
}

export async function fetchTrackLessonPlan(
  trackId: string
): Promise<TrackLessonPlan | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lesson_plans")
    .select("slug, content")
    .eq("track_id", trackId)
    .maybeSingle();

  if (error) {
    console.error("[fetchTrackLessonPlan]", error.message);
    return null;
  }
  if (!data) return null;

  const row = data as { slug: string; content: unknown };
  if (!isValidLessonPlanContent(row.content)) return null;

  return { slug: row.slug, content: row.content };
}
