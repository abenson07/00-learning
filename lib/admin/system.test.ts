import { describe, expect, it } from "vitest";

import { buildConfig } from "@/lib/config/registry";
import { createMemoryStore } from "@/lib/db/memory-store";
import { moveClock, parseSetting, serviceStatus } from "./system";

describe("system settings", () => {
  it("refuses bad values with the reason", () => {
    expect(() => parseSetting("quizPassPercent", "200")).toThrow("quizPassPercent");
    expect(parseSetting("quizPassPercent", "70")).toBe(70);
  });
  it("never shows key values", () => {
    expect(JSON.stringify(serviceStatus(false, { OPENROUTER_API_KEY: "sk-secret" }))).not.toContain("sk-secret");
  });
  it("won't move time in production", async () => {
    await expect(moveClock(createMemoryStore(), buildConfig([]), 1, false, { APP_ENV: "production" })).rejects.toThrow();
  });
});
