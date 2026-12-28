// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/articles/actions", () => ({ listenAction: vi.fn(async () => {}) }));

import { ListenPlayer } from "./listen-player";

const clips = [{ blockId: "a", src: "/a.wav", seconds: 1 }, { blockId: "b", src: "/b.wav", seconds: 1 }];

describe("listen player", () => {
  it("moves to the next block when one ends", () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    const { container } = render(<ListenPlayer slug="s" title="T" clips={clips} resume={{ index: 0, seconds: 0 }} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    fireEvent.ended(container.querySelector("audio")!);
    expect(container.querySelector("audio")!.getAttribute("src")).toBe("/b.wav");
    expect(play).toHaveBeenCalledTimes(2);
  });
});
