import type { Track, TrackEnrollment, TrackEnrollmentStatus } from "@/lib/tracks/types";

type RawRow = Record<string, unknown>;

export function mapTrack(row: RawRow): Track {
  return {
    id: String(row.id),
    slug: String(row.slug ?? ""),
    title: String(row.title ?? ""),
    description: String(row.description ?? ""),
    isPublished: Boolean(row.is_published),
    accessDurationDays:
      row.access_duration_days != null
        ? Number(row.access_duration_days)
        : null,
    createdAt: String(row.created_at ?? ""),
    updatedAt: String(row.updated_at ?? ""),
  };
}

export function mapTrackEnrollment(row: RawRow): TrackEnrollment {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    trackId: String(row.track_id),
    status: row.status as TrackEnrollmentStatus,
    enrolledAt: String(row.enrolled_at ?? ""),
    expiresAt: row.expires_at != null ? String(row.expires_at) : null,
  };
}
