import { NextResponse, type NextRequest } from "next/server";

import { sweepLapsed } from "@/lib/access/lapse";
import { getContext } from "@/lib/server/context";

/** Daily job. Vercel cron sends the secret as a bearer token. */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { store, clock } = await getContext();
  return NextResponse.json({ lapsed: await sweepLapsed(store, clock.now()) });
}
