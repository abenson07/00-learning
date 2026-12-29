/** Drives the running demo app and saves a picture of each step. */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { chromium, type Browser, type BrowserContext, type Locator, type Page } from "playwright";
import sharp from "sharp";

import { personaId } from "@/supabase/seed/learners";

export const BASE = process.env.BASE_URL ?? "http://localhost:3111";
export const DESKTOP = { width: 1440, height: 850, scale: 2 };
export const PHONE = { width: 390, height: 844, scale: 3 };
export type Size = typeof DESKTOP;

export type Shot = { file: string; caption: string; size: "desktop" | "phone" };
export type Flow = { id: string; title: string; scenario: string; admin?: boolean; run: (s: Session) => Promise<void> };

export const problems: string[] = [];
const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");

export class Session {
  page!: Page;
  shots: Shot[] = [];
  private context?: BrowserContext;
  private count = 0;
  constructor(private browser: Browser, readonly size: Size, private dir: string) {}

  get phone() {
    return this.size === PHONE;
  }

  /** Signs in as a seeded person, or nobody. */
  async as(key: string | null) {
    await this.context?.close();
    this.context = await this.browser.newContext({ viewport: { width: this.size.width, height: this.size.height }, deviceScaleFactor: this.size.scale, baseURL: BASE, hasTouch: this.phone, reducedMotion: "reduce" });
    if (key) await this.context.addCookies([{ name: "demo_user", value: personaId(key), url: BASE }]);
    this.page = await this.context.newPage();
    this.page.setDefaultTimeout(15_000);
  }

  async go(path: string) {
    await this.page.goto(path, { waitUntil: "networkidle" });
  }

  async settle() {
    await this.page.waitForLoadState("networkidle");
    await this.page.waitForTimeout(400);
  }

  /** Clicks and waits for the server to finish, if the click sends anything. */
  async press(target: Locator) {
    const sent = this.page.waitForResponse((r) => r.request().method() === "POST", { timeout: 3000 }).catch(() => null);
    await target.click();
    await (await sent)?.finished();
    await this.settle();
  }

  async click(name: string | RegExp, role: "button" | "link" = "button") {
    const from = this.page.url();
    const target = this.page.getByRole(role, { name }).first();
    if (role === "button") return this.press(target);
    // A client-side link can look idle before it has moved.
    await target.click();
    await this.page.waitForURL((url) => url.href !== from);
    await this.settle();
  }

  /** Back to the starting data. */
  async switcher() {
    const details = this.page.locator("[data-testid=demo-switcher]");
    await details.evaluate((el) => ((el as HTMLDetailsElement).open = true));
  }

  async reset() {
    await this.as(null);
    await this.go("/");
    await this.switcher();
    await this.press(this.page.getByRole("button", { name: "Reset demo data" }));
  }

  async scenario(label: RegExp) {
    await this.switcher();
    await this.press(this.page.getByRole("button", { name: label }));
  }

  async shot(caption: string, show?: string) {
    // A heading goes to the top, to show what's under it. Anything else goes to the middle, clear of the player.
    if (show) await this.page.locator(show).first().evaluate((el) => {
      const heading = /^H\d$/.test(el.tagName);
      if (heading) (el as HTMLElement).style.scrollMarginTop = "88px";
      el.scrollIntoView({ block: heading ? "start" : "center" });
    });
    await this.page.waitForTimeout(150);
    const size = this.phone ? "phone" : "desktop";
    const file = `${String(++this.count).padStart(2, "0")}-${size}.webp`;
    mkdirSync(this.dir, { recursive: true });
    await this.save(`${this.dir}/${file}`);
    this.shots.push({ file, caption, size });
  }

  async save(path: string) {
    const png = await this.page.screenshot({ style: "[data-testid=demo-switcher], nextjs-portal { display: none !important }" });
    await sharp(png).webp({ quality: 68 }).toFile(path);
  }

  /** Sideways scroll and serious accessibility problems on the current screen. */
  async audit(label: string) {
    const wide = await this.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (wide > 1) problems.push(`${label}: ${wide}px wider than the screen`);
    await this.page.addScriptTag({ content: axeSource });
    const found = await this.page.evaluate(async () => {
      const axe = (window as unknown as { axe: { run: (c: Document, o: object) => Promise<{ violations: { id: string; impact: string; nodes: { target: string[] }[] }[] }> } }).axe;
      const result = await axe.run(document, { resultTypes: ["violations"] });
      return result.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
    });
    found.forEach((f) => problems.push(`${label}: ${f}`));
  }

  async close() {
    await this.context?.close();
  }
}

const escape = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

export const htmlPage = (title: string, body: string) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(title)}</title>
<style>body{font:16px/1.5 system-ui,sans-serif;margin:0 auto;max-width:960px;padding:24px;color:#111;background:#fff}figure{margin:0 0 32px}img{max-width:100%;height:auto;border:1px solid #ddd;border-radius:8px}img.phone{max-width:320px}figcaption{margin-top:8px}a{color:inherit}</style></head>
<body>${body}</body></html>\n`;

export function writeFlowPage(dir: string, flow: Flow, shots: Shot[]) {
  const figures = shots.map((s) => `<figure><img class="${s.size}" src="${s.file}" alt="${escape(s.caption)}" loading="lazy"><figcaption>${s.size === "phone" ? "Phone. " : ""}${escape(s.caption)}</figcaption></figure>`).join("\n");
  writeFileSync(`${dir}/index.html`, htmlPage(flow.title, `<p><a href="../index.html">All flows</a></p><h1>${escape(flow.title)}</h1><p>${escape(flow.scenario)}</p>\n${figures}`));
}

export const launch = () => chromium.launch();
