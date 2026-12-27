export type Track = {
  id: string;
  slug: string;
  title: string;
  description: string;
  isPublished: boolean;
  accessDurationDays: number | null;
  createdAt: string;
  updatedAt: string;
};

export type TrackEnrollmentStatus = "active" | "lapsed" | "completed";

export type TrackEnrollment = {
  id: string;
  userId: string;
  trackId: string;
  status: TrackEnrollmentStatus;
  enrolledAt: string;
  expiresAt: string | null;
};
