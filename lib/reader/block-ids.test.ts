import { describe, expect, it } from "vitest";

import { assignBlockIds } from "./block-ids";
import { parseBlocks } from "./blocks";

const v1 = assignBlockIds(parseBlocks("Postgres stores rows in tables.\n\nSecond paragraph about queries."));
const ids = (md: string) => assignBlockIds(parseBlocks(md), v1).map((b) => b.id);

describe("block ids", () => {
  it("keeps the id through a typo fix", () =>
    expect(ids("Postgres stores rows in table.\n\nSecond paragraph about queries.")).toEqual(v1.map((b) => b.id)));
  it("gives a rewrite a new id", () =>
    expect(v1.map((b) => b.id)).not.toContain(ids("Completely different words here now.")[0]));
  it("keeps ids when blocks move", () =>
    expect(ids("Second paragraph about queries.\n\nPostgres stores rows in tables.")).toEqual([v1[1].id, v1[0].id]));
  it("gives duplicate paragraphs different ids", () => {
    const [a, b] = assignBlockIds(parseBlocks("Same.\n\nSame."));
    expect(a.id).not.toBe(b.id);
  });
});
