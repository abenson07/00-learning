import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { SCREENS } from "./routes";

const pages = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? pages(join(dir, e.name)) : e.name === "page.tsx" ? [dir.slice(3) || "/"] : []));

describe("screen list", () => {
  it("matches the app's pages", () => {
    expect(SCREENS.map((s) => s.route).sort()).toEqual(pages("app").sort());
  });
  it("has a loading and an error screen above every page", () => {
    expect(existsSync("app/loading.tsx") && existsSync("app/error.tsx") && existsSync("app/not-found.tsx")).toBe(true);
  });
});
