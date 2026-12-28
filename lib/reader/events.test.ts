import { describe, expect, it, vi } from "vitest";

import { createMemoryStore } from "@/lib/db/memory-store";
import { logReaderEvent } from "./events";

const now = new Date("2026-01-01");

describe("reader events", () => {
  it("keeps details and swallows failures", async () => {
    const store = createMemoryStore();
    await logReaderEvent(store, { user_id: "u", article_id: 1, event: "highlight_created", details: { length: 4 } }, now);
    expect((await store.find("reader_events"))[0].details).toEqual({ length: 4 });
    vi.spyOn(console, "error").mockImplementation(() => {});
    const broken = { ...store, insert: () => Promise.reject(new Error("down")) };
    await expect(logReaderEvent(broken, { user_id: "u", article_id: 1, event: "article_opened" }, now)).resolves.toBeUndefined();
  });
});
