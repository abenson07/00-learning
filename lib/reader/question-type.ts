import type { Config } from "@/lib/config/registry";
import { updateOne, type Store } from "@/lib/db/store";
import type { AIService } from "@/lib/services/ai/types";
import { recordUsage } from "@/lib/services/ai/usage";

/** Labels a question for analytics. Never affects the learner; a failure leaves it unlabeled. */
export async function labelQuestion(store: Store, ai: AIService, config: Config, message: { id: string; content: string; userId: string }, now: Date) {
  try {
    const types = (await store.find("question_types", { orderBy: "position" })).map((t) => t.name);
    if (!types.length) return;
    const reply = await ai.typeQuestion({ question: message.content, types });
    await recordUsage(store, config, reply, { userId: message.userId, purpose: "typing", now });
    if (types.includes(reply.output)) await updateOne(store, "ai_messages", { id: message.id }, { question_type: reply.output });
  } catch (error) {
    console.error("question not labeled", (error as Error).message);
  }
}
