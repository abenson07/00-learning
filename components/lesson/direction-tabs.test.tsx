// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DirectionTabs } from "./direction-tabs";

const options = [{ key: "a", label: "A", text: "first" }, { key: "b", label: "B", text: "second" }];

describe("direction tabs", () => {
  it("moves with the arrow keys", () => {
    render(<DirectionTabs options={options} selected="a" cookie="c" id="s" />);
    fireEvent.keyDown(screen.getByRole("tab", { name: "A" }), { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: "B" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("tabpanel").textContent).toBe("second");
  });
  it("shows no tabs for one option", () => {
    const { container } = render(<DirectionTabs options={options.slice(0, 1)} selected="a" cookie="c" id="t" />);
    expect(container.querySelector('[role="tab"]')).toBeNull();
  });
});
