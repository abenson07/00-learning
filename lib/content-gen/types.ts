import type { CurriculumLesson } from "@/lib/curriculum/lesson-plan-data";

export type ContentBatchStatus = "pending" | "generating" | "ready_for_review" | "approved" | "rejected";
export type ContentBatchItemType = "lesson" | "article";
export type ContentBatchItemReviewStatus = "pending" | "approved" | "rejected";

export type DraftLessonContent = Omit<CurriculumLesson, "number">;
export type DraftArticleContent = { title: string; description: string; category: string; content: string };
