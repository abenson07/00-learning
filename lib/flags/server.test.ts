// @vitest-environment jsdom
import { renderHook } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { fixedClock } from "@/lib/clock";
import { createMemoryStore } from "@/lib/db/memory-store";
import { FlagProvider, useFlag } from "./provider";
import { getFlag, loadFlagContext, resolveAll } from "./server";

const clock = fixedClock("2027-01-01T00:00:00Z");

describe("flags from the store", () => {
  it("gives the server and the provider the same answer", async () => {
    const store = createMemoryStore({ flag_defaults: [{ key: "library", value: false }] });
    await store.insert("user_flags", [{ user_id: "u", key: "badges", value: false, source: "manual" }]);
    const flags = resolveAll(await loadFlagContext(store, clock, "u"));
    for (const key of ["library", "badges", "notes"]) {
      const { result } = renderHook(() => useFlag(key), {
        wrapper: ({ children }: { children: ReactNode }) => createElement(FlagProvider, { flags } as never, children),
      });
      expect(result.current).toBe(await getFlag(store, clock, "u", key));
    }
  });
  it("uses defaults when nothing is stored", async () => {
    expect(await getFlag(createMemoryStore(), clock, null, "library")).toBe(true);
  });
});
