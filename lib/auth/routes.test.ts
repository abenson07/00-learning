import { describe, expect, it } from "vitest";

import { isPublicPath, LEGACY_REDIRECTS, safeReturnPath } from "./routes";

describe("routes", () => {
  it("keeps learner pages private", () => {
    expect(isPublicPath("/courses")).toBe(false);
    expect(isPublicPath("/notes")).toBe(false);
    expect(isPublicPath("/privacy")).toBe(true);
    expect(isPublicPath("/auth/login")).toBe(true);
  });
  it("ignores external return paths", () => {
    for (const bad of ["https://evil.test", "//evil.test", "/\\evil.test", 4]) expect(safeReturnPath(bad)).toBe("/");
    expect(safeReturnPath("/courses/a")).toBe("/courses/a");
  });
  it("sends the old ungated lesson pages to the course", () => {
    expect(LEGACY_REDIRECTS).toContainEqual({ source: "/lessons/:path*", destination: "/courses/movie-tracker" });
  });
});
