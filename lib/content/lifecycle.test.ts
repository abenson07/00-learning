import { describe, expect, it } from "vitest";

import type { ContentState } from "@/lib/db/types";
import { moveContent, type ContentEvent } from "./lifecycle";

const states: ContentState[] = ["draft", "in_review", "revising", "approved", "published", "superseded"];
const events: ContentEvent[] = ["submit", "requestChanges", "returned", "approve", "publish", "supersede", "edit"];
const allowed = ["draft submit", "in_review requestChanges", "revising returned", "in_review approve", "approved publish", "published supersede", "published edit", "draft edit", "in_review edit", "approved edit"];

describe("content lifecycle", () => {
  it("allows exactly the listed moves", () => {
    for (const s of states) for (const e of events) {
      if (allowed.includes(`${s} ${e}`)) expect(() => moveContent(s, e)).not.toThrow();
      else expect(() => moveContent(s, e)).toThrow();
    }
    expect(moveContent("in_review", "approve")).toBe("approved");
    expect(moveContent("published", "edit")).toBe("draft");
  });
});
