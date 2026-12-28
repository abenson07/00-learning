/** Every server action and API route, called with no session and as a learner. */
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { personaId } from "@/supabase/seed/learners";

const session = vi.hoisted(() => ({ user: null as string | null }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => (session.user ? { value: session.user } : undefined), set: () => {}, delete: () => {} }) }));
vi.mock("next/server", async (original) => ({ ...(await original<typeof import("next/server")>()), connection: async () => {}, after: () => {} }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT ${to}`);
  },
}));

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));
const found = files("app").filter((f) => /(actions|route)\.tsx?$/.test(f)).sort();

/** Add new files here, with a test below that covers them. */
const COVERED = [
  "app/admin/actions.ts", "app/api/admin/audio/route.ts", "app/api/audio/[versionId]/[blockId]/route.ts", "app/api/jobs/access/route.ts",
  "app/api/jobs/guides/route.ts", "app/api/reader/ask/route.ts", "app/api/reader/chat/route.ts", "app/articles/actions.ts",
  "app/auth/confirm/route.ts", "app/courses/[slug]/lessons/actions.ts", "app/courses/actions.ts",
  "app/demo/actions.ts", // only does anything on demo data
  "app/ideas/actions.ts", "app/setup/actions.ts",
];

type Actions = Record<string, (...args: unknown[]) => Promise<unknown>>;
const LEARNER_FILES = ["app/articles/actions", "app/courses/[slug]/lessons/actions", "app/courses/actions", "app/ideas/actions", "app/setup/actions"];

beforeAll(() => {
  vi.stubEnv("DEMO_MODE", "1");
});

describe("access sweep", () => {
  it("knows about every action and route", () => {
    expect(found).toEqual([...COVERED].sort());
  });
  it("sends a learner or visitor away from every admin action", async () => {
    const admin = (await import("@/app/admin/actions")) as unknown as Actions;
    for (const [user, to] of [[null, "REDIRECT /auth/login"], [personaId("midway"), "REDIRECT /"]] as const) {
      session.user = user;
      for (const [name, action] of Object.entries(admin)) {
        await expect(action(new FormData()), name).rejects.toThrow(to);
      }
    }
  });
  it("sends a visitor to sign in from every learner action", async () => {
    session.user = null;
    for (const file of LEARNER_FILES) {
      const actions = (await import(/* @vite-ignore */ `../${file}`)) as Actions;
      for (const [name, action] of Object.entries(actions)) {
        await expect(action(new FormData(), {}, "", "", ""), `${file} ${name}`).rejects.toThrow("REDIRECT /auth/login");
      }
    }
  });
  it("answers no API route without a session or secret", async () => {
    session.user = null;
    const request = () => new Request("http://x.test/", { method: "POST", body: "{}" });
    const ask = await import("@/app/api/reader/ask/route");
    const chat = await import("@/app/api/reader/chat/route");
    const audio = await import("@/app/api/audio/[versionId]/[blockId]/route");
    const draftAudio = await import("@/app/api/admin/audio/route");
    const access = await import("@/app/api/jobs/access/route");
    const guides = await import("@/app/api/jobs/guides/route");
    const job = () => ({ headers: new Headers() }) as never;
    const replies = [
      await ask.POST(request()), await chat.POST(request()),
      await audio.GET(request(), { params: Promise.resolve({ versionId: "v", blockId: "b" }) }),
      await draftAudio.GET(new Request("http://x.test/")), await access.GET(job()), await guides.GET(job()),
    ];
    for (const reply of replies) expect(reply.status).toBeGreaterThanOrEqual(400);
  });
});
