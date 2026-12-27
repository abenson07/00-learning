import { cache } from "react";

import { createClient } from "@/lib/supabase/server";
import { mapTrack } from "@/lib/tracks/map-track";
import type { Track } from "@/lib/tracks/types";

export type TrackWithLessonCount = Track & { lessonCount: number };

function lessonCountFromRow(row: {
  lesson_plans?:
    | { content?: { lessons?: unknown[] } }
    | { content?: { lessons?: unknown[] } }[]
    | null;
}): number {
  const plans = row.lesson_plans;
  const plan = Array.isArray(plans) ? plans[0] : plans;
  return plan?.content?.lessons?.length ?? 0;
}

export const fetchPublishedTracks = cache(
  async (): Promise<TrackWithLessonCount[]> => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("tracks")
      .select("*, lesson_plans(content)")
      .eq("is_published", true)
      .order("title");
    if (error || !data) return [];
    return data.map((row) => ({
      ...mapTrack(row as Record<string, unknown>),
      lessonCount: lessonCountFromRow(row),
    }));
  },
);

export const fetchTrackBySlug = cache(
  async (slug: string): Promise<TrackWithLessonCount | null> => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("tracks")
      .select("*, lesson_plans(content)")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();
    if (error || !data) return null;
    return {
      ...mapTrack(data as Record<string, unknown>),
      lessonCount: lessonCountFromRow(data),
    };
  },
);
