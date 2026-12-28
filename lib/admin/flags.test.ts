import { describe, expect, it } from "vitest";

import { clockFor } from "@/lib/clock";
import { createMemoryStore } from "@/lib/db/memory-store";
import { buildSeed } from "@/supabase/seed";
import { personaId } from "@/supabase/seed/learners";
import { personFlags, setDefault } from "./flags";

describe("flags screen", () => {
  it("changes defaults without touching personal values, and explains each one", async () => {
    const clock = clockFor(0);
    const store = createMemoryStore(buildSeed(clock.now()));
    const before = await store.find("user_flags");
    await setDefault(store, "highlights", "false");
    expect(await store.find("user_flags")).toEqual(before);
    const flags = await personFlags(store, clock, personaId("midway"));
    expect(flags.find((f) => f.key === "highlightAsk")).toMatchObject({ value: false });
    expect(JSON.stringify(flags.find((f) => f.key === "highlightAsk"))).toMatch(/depend/i);
    expect(flags.find((f) => f.key === "quizPointToPassage")).toMatchObject({ value: true });
    await expect(setDefault(store, "ab:1", "B")).rejects.toThrow();
  });
});
