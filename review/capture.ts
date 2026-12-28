/**
 * Pictures of every flow and screen, from a running demo server:
 *   DEMO_MODE=1 npm run build && DEMO_MODE=1 npx next start -p 3111
 *   npm run review              (or: npm run review -- reader gallery)
 */
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";

import { buildSeed } from "@/supabase/seed";
import { personaId } from "@/supabase/seed/learners";
import { movieApp } from "@/supabase/seed/content/movie-app";
import { BASE, DESKTOP, htmlPage, launch, PHONE, problems, Session, writeFlowPage, type Shot } from "./harness";
import { FLOWS } from "./flows";
import { SCREENS } from "./routes";

async function main() {
  const wanted = process.argv.slice(2);
  const home = await (await fetch(BASE)).text();
  // Never point this at real data: it resets everything it touches.
  if (!home.includes('data-testid="demo-switcher"')) throw new Error(`${BASE} isn't running on demo data.`);

  const browser = await launch();
  const failed: string[] = [];
  for (const flow of FLOWS.filter((f) => !wanted.length || wanted.includes(f.id))) {
    const dir = `review/flows/${flow.id}`;
    rmSync(dir, { recursive: true, force: true });
    const shots: Shot[] = [];
    for (const size of flow.admin ? [DESKTOP] : [DESKTOP, PHONE]) {
      const session = new Session(browser, size, dir);
      // Both sizes count from 01 so their files sit side by side.
      try {
        await session.reset();
        await flow.run(session);
      } catch (error) {
        failed.push(`${flow.id} (${size === PHONE ? "phone" : "desktop"}): ${(error as Error).message.split("\n").slice(0, 4).join(" ")}`);
        await session.page.screenshot({ path: `/tmp/fail-${flow.id}.png` }).catch(() => {});
      }
      shots.push(...session.shots);
      await session.close();
    }
    if (existsSync(dir)) writeFlowPage(dir, flow, shots);
    console.log(flow.id, shots.length);
    failed.filter((f) => f.startsWith(`${flow.id} `)).forEach((f) => console.log("  " + f));
  }

  if (!wanted.length || wanted.includes("gallery")) failed.push(...(await gallery(browser)));

  const flows = FLOWS.filter((f) => existsSync(`review/flows/${f.id}/index.html`));
  writeFileSync("review/flows/index.html", htmlPage("Review flows", `<h1>Review flows</h1><p>Every picture comes from the app running on fake data.</p><ul>${flows.map((f) => `<li><a href="${f.id}/index.html">${f.title}</a>: ${f.scenario}</li>`).join("")}</ul><p><a href="../gallery/index.html">Every screen</a></p>`));
  await browser.close();
  console.log(problems.length ? `\nPHONE AND ACCESSIBILITY:\n${problems.join("\n")}` : "\nNo phone or accessibility problems.");
  if (failed.length) {
    console.error(`\nFAILED:\n${failed.join("\n")}`);
    process.exit(1);
  }
}

async function gallery(browser: Awaited<ReturnType<typeof launch>>) {
  const dir = "review/gallery";
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const seed = buildSeed(new Date());
  const idea = seed.idea_projects!.find((p) => p.state === "intake")!;
  const batch = seed.content_batches!.find((b) => b.status === "ready_for_review")!;
  const item = seed.content_batch_items!.find((i) => i.batch_id === batch.id)!;
  const owner = Array.from({ length: 62 }, (_, i) => `learner-${i + 1}`).find((key) => personaId(key) === idea.user_id)!;
  const fill: Record<string, string> = { "{lesson3}": movieApp.lessons[2].id, "{idea}": idea.id, "{batch}": batch.id, "{item}": item.id, "{midway}": personaId("midway") };
  const failed: string[] = [];
  const entries: string[] = [];
  for (const size of [DESKTOP, PHONE]) {
    const session = new Session(browser, size, dir);
    await session.reset();
    for (const screen of SCREENS) {
      const learner = !screen.route.startsWith("/admin");
      if (size === PHONE && !learner) continue;
      const path = screen.path.replace(/\{\w+\}/g, (key) => fill[key]);
      const name = `${screen.route.replace(/\W+/g, "-").replace(/^-|-$/g, "") || "home"}-${size === PHONE ? "phone" : "desktop"}.webp`;
      try {
        await session.as(screen.as === "{ideaOwner}" ? owner : screen.as);
        await session.go(path);
        await session.save(`${dir}/${name}`);
        // Admin review is meant to work on a phone too.
        await session.audit(`${screen.route} ${size === PHONE ? "phone" : "desktop"}`);
        entries.push(`<figure><img class="${size === PHONE ? "phone" : "desktop"}" src="${name}" alt="${screen.route}" loading="lazy"><figcaption>${screen.route}</figcaption></figure>`);
      } catch (error) {
        failed.push(`gallery ${screen.route}: ${(error as Error).message.split("\n")[0]}`);
      }
    }
    await session.close();
  }
  writeFileSync(`${dir}/index.html`, htmlPage("Every screen", `<p><a href="../flows/index.html">Review flows</a></p><h1>Every screen</h1>${entries.join("\n")}`));
  console.log("gallery", readdirSync(dir).length - 1);
  return failed;
}

void main();
