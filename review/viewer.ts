/**
 * Small flows for Project Viewer, made from the pictures `npm run review` takes:
 *   npm run viewer
 * Writes docs/canvas/*.json, docs/canvas/shots/ and the canvas views in docs/project.yaml.
 */
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import sharp from "sharp";

import { AREAS, type ViewerFlow } from "./viewer-flows";

const PROJECT = "docs/project.yaml";
const START = "  # Flows, written by `npm run viewer` from review/viewer-flows.ts\n";
const END = "  # End of flows\n";
const isPhone = (src: string) => src.endsWith("-phone");

/** `flows/reader/02` or `gallery/home-phone`, as a file in review/. */
export const reviewFile = (src: string) => `review/${/-(desktop|phone)$/.test(src) ? src : `${src}-desktop`}.webp`;
export const shotFile = (src: string) => `docs/canvas/shots/${src.replace(/^(flows|gallery)\//, "").replaceAll("/", "-").replace(/-desktop$/, "")}.png`;

export function canvas(flow: ViewerFlow) {
  const old = readOld(`docs/canvas/${flow.id}.json`);
  const screens = flow.screens.map(([id, name, src]) => ({
    id, name,
    // Keep where Alex dragged a screen.
    ...(old.get(id) ?? {}),
    ...(isPhone(src) ? { w: 390, h: 844 } : { w: 1440, h: 850 }),
    src: shotFile(src),
  }));
  const links = flow.links ?? flow.screens.slice(1).map(([id], i) => [flow.screens[i][0], id, flow.screens[i][3] ?? ""]);
  return { name: flow.name, kind: flow.kind ?? "flow", screens, links: links.map(([from, to, label]) => ({ from, to, ...(label ? { label } : {}) })) };
}

function readOld(file: string) {
  try {
    const { screens } = JSON.parse(readFileSync(file, "utf8")) as { screens: { id: string; x?: number; y?: number }[] };
    return new Map(screens.filter((s) => s.x !== undefined && s.y !== undefined).map((s) => [s.id, { x: s.x, y: s.y }]));
  } catch {
    return new Map<string, { x?: number; y?: number }>();
  }
}

async function main() {
  const flows = AREAS.flatMap((a) => a.flows);
  const files = flows.map((f) => ({ id: f.id, text: `${JSON.stringify(canvas(f), null, 2)}\n` }));

  rmSync("docs/canvas/shots", { recursive: true, force: true });
  mkdirSync("docs/canvas/shots", { recursive: true });
  const pictures = [...new Set(flows.flatMap((f) => f.screens.map((s) => s[2])))];
  await Promise.all(pictures.map((src) => sharp(reviewFile(src)).png({ palette: true, colours: 256, dither: 0, effort: 7 }).toFile(shotFile(src))));

  for (const f of readdirSync("docs/canvas").filter((f) => f.endsWith(".json") && !files.some((x) => `${x.id}.json` === f))) rmSync(`docs/canvas/${f}`);
  for (const f of files) writeFileSync(`docs/canvas/${f.id}.json`, f.text);

  const views = AREAS.flatMap((a) => a.flows.map((f) => `  - id: ${f.id}\n    name: ${f.name}\n    type: canvas\n    source: docs/canvas/${f.id}.json\n${a.group ? `    group: ${a.group}\n` : ""}`)).join("");
  const yaml = readFileSync(PROJECT, "utf8");
  const [from, to] = [yaml.indexOf(START), yaml.indexOf(END)];
  if (from < 0 || to < 0) throw new Error(`${PROJECT} has lost the comments around its flows.`);
  writeFileSync(PROJECT, yaml.slice(0, from + START.length) + views + yaml.slice(to));
  console.log(`${files.length} flows, ${pictures.length} pictures`);
}

if (process.argv[1]?.endsWith("viewer.ts")) void main();
