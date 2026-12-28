import { describe, expect, it } from "vitest";

import { createMemoryStore } from "@/lib/db/memory-store";
import { loadNotebook } from "./notebook";

describe("notebook", () => {
  it("searches quotes, notes and questions, and reads only your own", async () => {
    const store = createMemoryStore();
    await store.insert("article", [{ id: 1, slug: "a", article_name: "A" }]);
    await store.insert("highlights", [{ id: "h", user_id: "u", article_id: 1, quote: "apples" }, { id: "x", user_id: "other", article_id: 1, quote: "apples" }]);
    await store.insert("notes", [{ user_id: "u", article_id: 1, body: "pears" }]);
    await store.insert("ai_threads", [{ id: "t", user_id: "u", article_id: 1, kind: "ask" }]);
    await store.insert("ai_messages", [{ thread_id: "t", role: "user", content: "what about plums?" }]);
    expect((await loadNotebook(store, "u"))[0].items).toHaveLength(3);
    for (const q of ["apples", "pears", "plums"]) expect((await loadNotebook(store, "u", q))[0].items).toHaveLength(1);
  });
});
