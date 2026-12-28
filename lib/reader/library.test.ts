import { describe, expect, it } from "vitest";

import type { Row } from "@/lib/db/types";
import { libraryItems } from "./library";

const article = (id: number, slug: string, body: string) => ({ id, slug, article_name: slug, summary: "about", body_md: body, current_version_id: "v" }) as Row<"article">;

describe("library", () => {
  const all = [article(1, "open", "x"), article(2, "shut", "secretword")];
  const access = new Map([["shut", false]]);
  it("never matches locked body text, and filters with search", () => {
    expect(libraryItems(all, access, { query: "secretword" })).toEqual([]);
    expect(libraryItems(all, access, { query: "about", unlockedOnly: true }).map((a) => a.slug)).toEqual(["open"]);
  });
});
