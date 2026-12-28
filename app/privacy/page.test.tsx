// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import PrivacyPage from "./page";

describe("privacy policy", () => {
  it("says who can read AI questions", () => {
    render(<PrivacyPage />);
    expect(screen.getByText(/can read the questions you ask the AI/)).toBeTruthy();
    expect(screen.getByText(/never shown to Alex/)).toBeTruthy();
  });
});
