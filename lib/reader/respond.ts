import { after } from "next/server";

import { getContext, type Signed } from "@/lib/server/context";
import { getAI } from "@/lib/services/ai";
import { answerAsk, AskError, prepareAsk, type AskInput } from "./ask";
import { labelQuestion } from "./question-type";

/** Streams the answer as plain text. Refusals are JSON with a status. */
export async function respondToQuestion(request: Request, kind: AskInput["kind"]) {
  const context = await getContext();
  if (!context.viewer) return Response.json({ error: "Sign in first." }, { status: 401 });
  const signed = context as Signed;
  try {
    const body = (await request.json()) as Partial<AskInput>;
    const prepared = await prepareAsk(signed, {
      slug: String(body.slug ?? ""), question: String(body.question ?? ""), kind,
      quote: body.quote ? String(body.quote) : null, highlightId: body.highlightId ?? null, threadId: body.threadId ?? null,
    });
    after(() => labelQuestion(context.store, getAI(context.config), context.config, { id: prepared.asked.id, content: prepared.asked.content, userId: signed.viewer.id }, context.clock.now()));
    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        try {
          await answerAsk(signed, prepared, (text) => controller.enqueue(encoder.encode(text)));
          controller.close();
        } catch (error) {
          console.error("reader answer failed", (error as Error).message);
          controller.error(error);
        }
      },
    });
    return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8", "x-thread-id": prepared.thread.id, "x-throttled": prepared.throttled ? "1" : "0" } });
  } catch (error) {
    if (error instanceof AskError) return Response.json({ error: error.message }, { status: error.status });
    console.error("reader question failed", (error as Error).message);
    return Response.json({ error: "Something went wrong. Try again." }, { status: 500 });
  }
}
