/** Fetches a saved guide page and reduces it to text that only changes when the content does. */
import { createHash } from "node:crypto";

export interface GuidanceChecker {
  name: string;
  snapshot(url: string): Promise<{ text: string; hash: string }>;
}

const MONTHS = "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";
const DATES = new RegExp(`\\b(?:\\d{4}-\\d{2}-\\d{2}|\\d{1,2}/\\d{1,2}/\\d{2,4}|(?:${MONTHS})\\.? \\d{1,2}(?:, \\d{4})?)\\b`, "gi");

export function normalizePage(html: string): string {
  const main = /<main[\s\S]*?<\/main>/i.exec(html)?.[0] ?? html;
  return main
    .replace(/<(script|style|nav|header|footer)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(DATES, "")
    .replace(/\s+/g, " ")
    .trim();
}

export const hashText = (text: string) => createHash("sha256").update(text).digest("hex");

/** https to a public host name only. */
export function isAllowedGuideUrl(url: string): boolean {
  try {
    const { protocol, hostname, port, username } = new URL(url);
    return protocol === "https:" && !port && !username && hostname.includes(".") && !/^[\d.]+$/.test(hostname) && !hostname.includes(":") && !/(^|\.)(localhost|local|internal)$/i.test(hostname);
  } catch {
    return false;
  }
}

function checker(name: string, load: (url: string) => Promise<string>): GuidanceChecker {
  return {
    name,
    async snapshot(url) {
      if (!isAllowedGuideUrl(url)) throw new Error("Only public https addresses can be checked.");
      const text = normalizePage(await load(url));
      return { text, hash: hashText(text) };
    },
  };
}

export const fakeGuidance = (pages: Record<string, string> = {}) =>
  checker("fake", async (url) => pages[url] ?? `<main>Stand-in text: the page at ${url} as last saved.</main>`);

export const realGuidance = (send: typeof fetch = fetch) =>
  checker("real", async (url) => {
    const response = await send(url, { redirect: "error", signal: AbortSignal.timeout(20_000) });
    if (!response.ok) throw new Error(`The page answered ${response.status}.`);
    return response.text();
  });
