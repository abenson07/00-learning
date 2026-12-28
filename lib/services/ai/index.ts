import type { Config } from "@/lib/config/registry";
import { isDemoMode } from "@/lib/demo/mode";
import { createFakeAI } from "./fake";
import { createOpenRouterAI } from "./openrouter";
import type { AIService } from "./types";

/** The demo always uses the fake, so it can never spend money. */
export function getAI(config: Config, env: Record<string, string | undefined> = process.env): AIService {
  const apiKey = env.OPENROUTER_API_KEY;
  return apiKey && !isDemoMode(env) ? createOpenRouterAI({ apiKey, config }) : createFakeAI();
}
