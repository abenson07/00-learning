import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const sources = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? sources(join(dir, e.name)) : /(?<!\.test)\.(ts|tsx|mjs)$/.test(e.name) ? [join(dir, e.name)] : []));

describe(".env.example", () => {
  it("names every variable the code reads", () => {
    const code = [...["app", "components", "lib", "scripts", "review", "supabase/functions"].flatMap(sources), "next.config.ts", "proxy.ts"].map((f) => readFileSync(f, "utf8")).join("\n");
    const read = [...code.matchAll(/env(?:\.get\(")?\.?([A-Z][A-Z0-9_]{2,})/g)].map((m) => m[1]).filter((n) => n !== "NODE_ENV");
    const listed = readFileSync(".env.example", "utf8");
    expect([...new Set(read)].filter((name) => !listed.includes(name))).toEqual([]);
  });
});
