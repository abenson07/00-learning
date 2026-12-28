import { describe, expect, it, vi } from "vitest";

import { createMemoryStore } from "@/lib/db/memory-store";
import { sendEmail } from "./index";

describe("fake email", () => {
  it("writes one row per send", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    const store = createMemoryStore();
    await sendEmail(store, { to: "a@example.com", subject: "s", body: "b" }, new Date("2026-01-01"));
    expect(await store.find("email_outbox")).toHaveLength(1);
  });
});
