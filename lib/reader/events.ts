import type { Row, ReaderEventName } from "@/lib/db/types";
import type { Store } from "@/lib/db/store";

export type ReaderEvent = Pick<Row<"reader_events">, "user_id" | "article_id"> & {
  event: ReaderEventName;
  version_id?: string | null;
  block_id?: string | null;
  details?: Record<string, unknown>;
};

/** Analytics only: a failure is logged and never gets in the way of reading. */
export async function logReaderEvent(store: Store, event: ReaderEvent, now: Date) {
  try {
    await store.insert("reader_events", [{ version_id: null, block_id: null, details: {}, ...event, at: now.toISOString() }]);
  } catch (error) {
    console.error("reader event not saved", event.event, (error as Error).message);
  }
}
