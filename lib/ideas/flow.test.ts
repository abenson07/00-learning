import { describe, expect, it, vi } from "vitest";

import { startCourse } from "@/lib/access/start";
import { buildConfig } from "@/lib/config/registry";
import { createMemoryStore } from "@/lib/db/memory-store";
import { approve, publishBatch } from "@/lib/content/review";
import { getCourse } from "@/lib/courses/queries";
import { createFakeAI } from "@/lib/services/ai/fake";
import { fakeSpeech } from "@/lib/services/speech";
import { buildSeed } from "@/supabase/seed";
import { personaId } from "@/supabase/seed/learners";
import { approveBrief, chooseTier, deliverCourse, describeIdea, generateCourse, ideaPrice, intakeMessage, payForIdea, quote, sharedCandidates, SIZINGS_PER_DAY } from "./flow";

const now = new Date("2026-06-01T00:00:00Z");
const config = { ...buildConfig([]), guidedRequestEmail: "alex@example.com", sharedDiscountPercent: 10, bundleDiscountPercent: 20 };
const ai = createFakeAI();
const user = personaId("new");
const choice = { offering: "guided" as const, guidedMode: "cohort" as const, shared: false, allCourses: true };
const setup = () => createMemoryStore(buildSeed(now));
const describeIt = (store: ReturnType<typeof setup>) => describeIdea(store, ai, config, { userId: user, levelId: null, description: "A plant app" }, now);

describe("idea to plan", () => {
  it("limits sizing, and leaves an unknown size to the learner", async () => {
    const store = setup();
    const odd = { ...ai, sizeIdea: async () => ({ output: { tier: "?", reason: "" }, model: "f", tokensIn: 1, tokensOut: 1, costUsd: 0 }) };
    expect((await describeIdea(store, odd, config, { userId: user, levelId: null, description: "x" }, now)).suggested_tier_id).toBeNull();
    for (let i = 1; i < SIZINGS_PER_DAY; i++) await describeIt(store);
    await expect(describeIt(store)).rejects.toThrow("tomorrow");
  });
  it("discounts in a fixed order, and waits for a quote on custom work", async () => {
    expect(ideaPrice({ price_cents: 1000, course_count: 2 }, { quoted_price_cents: null, quoted_course_count: null }, { shared: true, allCourses: true }, config)).toEqual({ total: 720, count: 2 });
    const store = setup();
    const project = await describeIt(store);
    const custom = (await store.find("size_tiers", { where: { is_custom: true } }))[0];
    await chooseTier(store, user, project.id, custom.id, now);
    await expect(payForIdea(store, config, user, project.id, choice, now)).rejects.toThrow();
    await quote(store, project.id, 0, 2, now);
    await payForIdea(store, config, user, project.id, choice, now);
    expect(await store.find("user_flags", { where: { user_id: user, key: `exclusive:${project.id}` } })).toHaveLength(1);
    expect(await store.find("email_outbox", { where: { to: "alex@example.com", sent_at: now.toISOString() } })).toHaveLength(1);
  });
  it("chats, generates once, and delivers an unstarted private course", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    const store = setup();
    const project = await describeIt(store);
    const [tier] = await store.find("size_tiers", { orderBy: "position" });
    await chooseTier(store, user, project.id, tier.id, now);
    await payForIdea(store, config, user, project.id, choice, now);
    for (const message of ["gardeners", "reminders", "phone"]) await intakeMessage(store, ai, config, user, project.id, message, now);
    const [planned] = await store.find("idea_projects", { where: { id: project.id } });
    expect(planned.brief).toContain("gardeners");
    expect((await store.find("ai_usage_events", { where: { project_id: project.id } })).every((e) => e.purpose === "intake")).toBe(true);
    await approveBrief(store, user, project.id, planned.brief!, now);
    await generateCourse(store, ai, config, project.id, now);
    await generateCourse(store, ai, config, project.id, now);
    const batches = await store.find("content_batches", { where: { idea_project_id: project.id } });
    expect(batches).toHaveLength(1);
    await approve(store, batches[0].id);
    await publishBatch(store, fakeSpeech, batches[0].id, now);
    await deliverCourse(store, project.id, batches[0].track_id!, now);
    const [track] = await store.find("tracks", { where: { id: batches[0].track_id! } });
    expect((await getCourse(store, track.slug, user, now))!.state).toBe("unstarted");
    expect(await getCourse(store, track.slug, personaId("midway"), now)).toBeNull();
    expect(await sharedCandidates(store)).toHaveLength(0);
    await startCourse(store, user, track.id, now);
  });
  it("writes the brief itself when the budget is used up, or says why it failed", async () => {
    const store = setup();
    const project = await describeIt(store);
    await store.update("idea_projects", { id: project.id }, { state: "intake", intake_cost_microusd: 1e9 });
    await intakeMessage(store, ai, config, user, project.id, "more", now);
    expect((await store.find("idea_projects", { where: { id: project.id } }))[0].brief).toContain("A plant app");
    await approveBrief(store, user, project.id, "brief", now);
    await generateCourse(store, { ...ai, generateCourse: () => Promise.reject(new Error("bad shape")) }, config, project.id, now);
    expect((await store.find("idea_projects", { where: { id: project.id } }))[0]).toMatchObject({ state: "failed", failure_reason: "bad shape" });
  });
});
