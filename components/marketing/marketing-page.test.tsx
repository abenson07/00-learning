// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { listCourses } from "@/lib/courses/queries";
import { createMemoryStore } from "@/lib/db/memory-store";
import { buildSeed } from "@/supabase/seed";
import { MarketingPage } from "./marketing-page";

describe("marketing page", () => {
  it("lists published courses and hides idea to plan when its flag is off", async () => {
    const now = new Date("2026-06-01T00:00:00Z");
    const store = createMemoryStore(buildSeed(now));
    await store.update("tracks", { slug: "follow-up" }, { is_published: false });
    const [levels, courses] = [await store.find("levels"), await listCourses(store, null, now)];
    render(<MarketingPage levels={levels} courses={courses} ideaToPlan={false} />);
    expect(screen.getByRole("heading", { name: "Movie App" })).toBeTruthy();
    expect(screen.queryByText(/Follow-up app/)).toBeNull();
    expect(screen.queryByText("Bring your own idea")).toBeNull();
  });
});
