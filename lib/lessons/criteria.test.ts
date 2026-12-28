import { describe, expect, it } from "vitest";

import { createMemoryStore } from "@/lib/db/memory-store";
import { setCriterion } from "./criteria";

const base = { userId: "u", trackId: "t", lessonId: "l", now: new Date("2026-01-01T00:00:00Z") };
const report = { id: "c", text: "x", kind: "report_back" as const };

describe("criteria", () => {
  it("refuses a blank report and allows unticking", async () => {
    const store = createMemoryStore();
    await expect(setCriterion(store, { ...base, criterion: report, on: true, report: "   " })).rejects.toThrow();
    await setCriterion(store, { ...base, criterion: report, on: true, report: "done" });
    await setCriterion(store, { ...base, criterion: report, on: false });
    const [row] = await store.find("criterion_progress");
    expect([row.ticked_at, row.report_text]).toEqual([null, "done"]);
  });
});
