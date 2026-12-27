export type ContentQueueType = "new_topic" | "update_needed";
export type ContentQueueStatus = "open" | "in_progress" | "resolved" | "dismissed";
export type ContentQueueItem = {
  id: string;
  queueType: ContentQueueType;
  articleId: number | null;
  topicId: string | null;
  reason: string;
  status: ContentQueueStatus;
  createdAt: string;
};
