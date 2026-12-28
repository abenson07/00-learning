import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { canvas, reviewFile, shotFile } from "./viewer";
import { AREAS } from "./viewer-flows";

const flows = AREAS.flatMap((a) => a.flows);
const pictures = flows.flatMap((f) => f.screens.map((s) => s[2]));

describe("viewer flows", () => {
  it("uses every screen, desktop and phone", () => {
    const used = new Set(pictures.map(reviewFile));
    const all = readdirSync("review/gallery").filter((f) => f.endsWith(".webp")).map((f) => `review/gallery/${f}`);
    expect(all.filter((f) => !used.has(f))).toEqual([]);
  });
  it("keeps flows small, with unique IDs and links that lead somewhere", () => {
    expect(new Set(flows.map((f) => f.id)).size).toBe(flows.length);
    for (const flow of flows) {
      const ids = flow.screens.map((s) => s[0]);
      expect(ids.length, flow.id).toBeLessThanOrEqual(6);
      expect(new Set(ids).size, flow.id).toBe(ids.length);
      for (const { from, to } of canvas(flow).links) expect(ids, flow.id).toEqual(expect.arrayContaining([from, to]));
    }
  });
  it("matches what `npm run viewer` wrote", () => {
    const yaml = readFileSync("docs/project.yaml", "utf8");
    for (const flow of flows) {
      expect(JSON.parse(readFileSync(`docs/canvas/${flow.id}.json`, "utf8")), flow.id).toEqual(canvas(flow));
      expect(yaml).toContain(`source: docs/canvas/${flow.id}.json\n`);
    }
    expect([...new Set(pictures.map(shotFile))].filter((f) => !existsSync(f))).toEqual([]);
  });
});
