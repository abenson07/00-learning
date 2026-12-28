import type { Signed } from "@/lib/server/context";

/** Opening a finished lesson clears its Changed mark. Progress is untouched. */
export async function markSeen({ store, viewer }: Signed, trackId: string, lessonId: string, versionId: string) {
  await store.upsert("lesson_version_seen", [{ user_id: viewer.id, track_id: trackId, lesson_id: lessonId, version_id: versionId }], ["user_id", "track_id", "lesson_id"]);
}
