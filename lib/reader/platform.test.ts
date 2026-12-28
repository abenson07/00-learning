import { describe, expect, it } from "vitest";

import type { Row } from "@/lib/db/types";
import { platformLines, visibleBlocks } from "./article";

const block = (id: string, product: string) => ({ id, type: "paragraph" as const, text: id, product });

describe("platform content", () => {
  const blocks = [block("a", "supabase"), block("b", "firebase")];
  it("shows both chosen products, or all with none chosen", () => {
    expect(visibleBlocks(blocks, new Set(["supabase", "firebase"]))).toHaveLength(2);
    expect(visibleBlocks(blocks, null)).toHaveLength(2);
  });
  it("adds the platform line only for a chosen platform", () => {
    const derivative = [{ slug: "d", article_name: "D", product_id: "p", current_version_id: "v" }] as Row<"article">[];
    const products = [{ id: "p", name: "Firebase" }] as Row<"products">[];
    expect(platformLines(derivative, products, ["p"])).toEqual([{ slug: "d", title: "D", platform: "Firebase" }]);
    expect(platformLines(derivative, products, [])).toEqual([]);
  });
});
