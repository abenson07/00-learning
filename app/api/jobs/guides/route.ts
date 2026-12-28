import { NextResponse, type NextRequest } from "next/server";

import { checkDueGuides } from "@/lib/guides/check";
import { getContext } from "@/lib/server/context";
import { fakeGuidance, realGuidance } from "@/lib/services/guidance";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { store, clock, config, demo } = await getContext();
  return NextResponse.json({ checked: await checkDueGuides(store, demo ? fakeGuidance() : realGuidance(), clock.now(), config.guidanceCheckEveryDays) });
}
