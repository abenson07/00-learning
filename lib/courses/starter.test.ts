import { describe, expect, it } from "vitest";

import { cloneCommands } from "./starter";

describe("starter clone", () => {
  it("builds the commands", () => expect(cloneCommands("https://github.com/a/app.git")).toBe("git clone https://github.com/a/app.git\ncd app"));
  it("refuses shell characters", () => {
    for (const bad of ["https://github.com/a/app;rm -rf ~", "https://github.com/a/$(id)", "git@github.com:a/b", "http://github.com/a/b"]) expect(cloneCommands(bad)).toBeNull();
  });
  it("hides when empty", () => expect(cloneCommands(null)).toBeNull());
});
