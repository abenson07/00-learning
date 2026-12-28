import { describe, expect, it } from "vitest";

import { fakeGuidance } from "./index";

const url = "https://docs.example.com/a";
const hash = async (html: string) => (await fakeGuidance({ [url]: html }).snapshot(url)).hash;

describe("guidance checker", () => {
  it("ignores date changes and catches text changes", async () => {
    expect(await hash("<p>Updated March 3, 2026. Click Save.</p>")).toBe(await hash("<p>Updated April 9, 2026. Click Save.</p>"));
    expect(await hash("<p>Click Save.</p>")).not.toBe(await hash("<p>Click Publish.</p>"));
  });
  it("refuses http and private addresses", async () => {
    for (const bad of ["http://docs.example.com", "https://localhost/x", "https://10.0.0.1/", "https://[::1]/", "https://db.internal/"]) {
      await expect(fakeGuidance().snapshot(bad)).rejects.toThrow();
    }
  });
});
