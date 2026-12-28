import { describe, expect, it } from "vitest";

import { createMemoryStore } from "@/lib/db/memory-store";
import { buildSeed } from "@/supabase/seed";
import { removeRow, rowFrom, saveRow } from "./lists";

const form = (values: Record<string, string>) => Object.entries(values).reduce((f, [k, v]) => (f.set(k, v), f), new FormData());

describe("lists", () => {
  it("won't delete what's in use, and saves a new order", async () => {
    const store = createMemoryStore(buildSeed(new Date("2026-06-01")));
    const [level] = await store.find("levels", { orderBy: "position" });
    await expect(removeRow(store, "levels", level.id)).rejects.toThrow("in use");
    await saveRow(store, "levels", level.id, { position: 9 });
    expect((await store.find("levels", { orderBy: "position" })).at(-1)!.id).toBe(level.id);
  });
  it("checks values", () => {
    expect(() => rowFrom("guides", form({ name: "g", watched_urls: "http://x.test" }))).toThrow("https");
    expect(() => rowFrom("video_slots", form({ title: "t", placement: "dashboard", video_url: "https://evil.test" }))).toThrow("YouTube");
    expect(() => rowFrom("products", form({ name: "n", kind: "other" }))).toThrow();
  });
});
