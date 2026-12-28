import { createMemoryStore } from "@/lib/db/memory-store";
import { describe, expect, it } from "vitest";

import { buildSeed } from "./index";
import { PERSONAS, personaId } from "./learners";

const now = new Date("2027-01-01T12:00:00Z");
const seed = buildSeed(now);
const enrollments = (key: string) => seed.track_enrollments!.filter((e) => e.user_id === personaId(key));

describe("seeded learners", () => {
  it("covers every required state", () => {
    expect(enrollments("new")).toHaveLength(0);
    expect(enrollments("completed")[0].status).toBe("completed");
    expect(enrollments("lapsed")[0].status).toBe("lapsed");
    expect(new Date(enrollments("expiring")[0].expires_at!).getTime() - now.getTime()).toBe(3 * 86_400_000);
    expect(enrollments("two").map((e) => e.status)).toEqual(["active", "unstarted"]);
    expect(enrollments("sequence").map((e) => e.status)).toContain("queued");
    expect(PERSONAS.every((p) => seed.profiles!.some((r) => r.id === p.id))).toBe(true);
    expect(seed.profiles!.length).toBeGreaterThan(40);
  });
  it("is the same every time", () => expect(buildSeed(now)).toEqual(seed));
  it("has no duplicate ids or flags", () => {
    for (const [name, rows] of Object.entries(seed)) {
      const ids = (rows as { id?: unknown }[]).map((r) => r.id).filter(Boolean);
      expect(new Set(ids).size, name).toBe(ids.length);
    }
    const flags = seed.user_flags!.map((f) => `${f.user_id}|${f.key}`);
    expect(new Set(flags).size).toBe(flags.length);
  });
});

describe("seeded activity and ideas", () => {
  it("puts one article past the A/B minimum and one below", () => {
    const readers = (testIndex: number, v: string) => {
      const test = seed.ab_tests![testIndex];
      return seed.user_flags!.filter((f) => f.key === `ab:${test.article_id}` && f.value === v).length;
    };
    expect(Math.min(readers(0, "A"), readers(0, "B"))).toBeGreaterThanOrEqual(30);
    expect(readers(1, "A")).toBeLessThan(30);
  });
  it("has a project in every state", () => expect(new Set(seed.idea_projects!.map((p) => p.state)).size).toBe(9));
});

describe("resetting", () => {
  it("starts clean even after rows were changed", async () => {
    const now = new Date("2026-06-01");
    const store = createMemoryStore(buildSeed(now));
    await store.update("video_slots", { placement: "dashboard" }, { video_url: "https://youtu.be/x" });
    expect(buildSeed(now).video_slots!.every((v) => v.video_url === null)).toBe(true);
  });
});
