import { describe, expect, it } from "vitest";

import { videoSource } from "./embed";

describe("video slots", () => {
  it("accepts YouTube, Vimeo and files, and refuses the rest", () => {
    expect(videoSource("https://youtu.be/abcdefgh")?.kind).toBe("iframe");
    expect(videoSource("https://vimeo.com/12345")?.src).toContain("player.vimeo.com");
    expect(videoSource("https://cdn.example.com/a.mp4")?.kind).toBe("file");
    for (const bad of [null, "http://vimeo.com/1", "https://evil.test/watch", "javascript:alert(1)"]) expect(videoSource(bad)).toBeNull();
  });
});
