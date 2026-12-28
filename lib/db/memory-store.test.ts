import { describe, expect, it } from "vitest";

import { createMemoryStore } from "./memory-store";
import { findOne, updateOne } from "./store";

describe("memory store", () => {
  it("fills ids and defaults and filters", async () => {
    const s = createMemoryStore();
    await s.insert("track_enrollments", [{ user_id: "u", track_id: "t" }]);
    const row = await findOne(s, "track_enrollments", { user_id: "u", completed_at: null });
    expect(row?.status).toBe("unstarted");
    expect(row?.id).toBeTruthy();
  });
  it("throws when an update changes nothing", async () => {
    await expect(updateOne(createMemoryStore(), "levels", { id: "x" }, { name: "n" })).rejects.toThrow(/Nothing was updated/);
  });
  it("upserts on the conflict columns and removes", async () => {
    const s = createMemoryStore();
    await s.upsert("user_flags", [{ user_id: "u", key: "k", value: true, source: "manual" }], ["user_id", "key"]);
    await s.upsert("user_flags", [{ user_id: "u", key: "k", value: false, source: "manual" }], ["user_id", "key"]);
    expect(await s.find("user_flags")).toHaveLength(1);
    expect(await s.remove("user_flags", { user_id: "u" })).toBe(1);
  });
  it("hands out copies", async () => {
    const s = createMemoryStore({ levels: [{ id: "1", slug: "a", name: "A", position: 1, description: "", generation_template: "" }] });
    (await s.find("levels"))[0].name = "changed";
    expect((await s.find("levels"))[0].name).toBe("A");
  });
});
