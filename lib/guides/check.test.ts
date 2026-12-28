import { describe, expect, it } from "vitest";

import { createMemoryStore } from "@/lib/db/memory-store";
import { fakeGuidance } from "@/lib/services/guidance";
import { buildSeed } from "@/supabase/seed";
import { GUIDE_TEXT, GUIDE_URL } from "@/supabase/seed/content/lists";
import { checkDueGuides, checkGuide, markCurrent } from "./check";

const now = new Date("2026-06-01T00:00:00Z");
const same = fakeGuidance({ [GUIDE_URL]: GUIDE_TEXT });
const changed = fakeGuidance({ [GUIDE_URL]: "New buttons." });

async function setup() {
  const store = createMemoryStore(buildSeed(now));
  return { store, guide: (await store.find("guides"))[0] };
}
const open = (store: Awaited<ReturnType<typeof setup>>["store"]) => store.find("content_queue_items", { where: { status: "open", queue_type: "update_needed", url: GUIDE_URL } });

describe("guide checks", () => {
  it("names the steps once, then accepts the new text", async () => {
    const { store, guide } = await setup();
    expect(await checkGuide(store, same, guide, now)).toBe("current");
    expect(await checkGuide(store, changed, guide, now)).toBe("changed");
    await checkGuide(store, changed, guide, now);
    expect(await open(store)).toHaveLength(1);
    expect((await open(store))[0].reason).toContain("lesson 6");
    await markCurrent(store, guide.id, now);
    expect(await open(store)).toHaveLength(0);
    expect(await checkGuide(store, changed, (await store.find("guides"))[0], now)).toBe("current");
  });
  it("records a fetch failure and skips what isn't due", async () => {
    const { store, guide } = await setup();
    const down = { name: "down", snapshot: () => Promise.reject(new Error("offline")) };
    expect(await checkGuide(store, down, guide, now)).toBe("couldnt_check");
    expect(await checkDueGuides(store, same, now, 7)).toBe(0);
  });
});
