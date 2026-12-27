import { NextRequest, NextResponse } from "next/server";

import { enqueueContentQueueItem } from "@/lib/content-queue/enqueue";
import { createServiceRoleClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const secret = request.headers.get("x-content-events-secret");
  if (!secret || secret !== process.env.CONTENT_EVENTS_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (
    !body ||
    typeof body !== "object" ||
    !("queueType" in body) ||
    !("reason" in body) ||
    !["new_topic", "update_needed"].includes((body as Record<string, unknown>).queueType as string) ||
    typeof (body as Record<string, unknown>).reason !== "string"
  ) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const payload = body as {
    queueType: "new_topic" | "update_needed";
    articleId?: number;
    topicId?: string;
    reason: string;
  };

  const supabase = createServiceRoleClient();
  await enqueueContentQueueItem(supabase, payload);

  return NextResponse.json({ ok: true });
}
