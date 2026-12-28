import { silentWav } from "@/lib/reader/audio";
import { getContext } from "@/lib/server/context";

/** Stand-in audio for listening to a draft before it's published. */
export async function GET(request: Request) {
  const { viewer } = await getContext();
  if (viewer?.role !== "admin") return new Response(null, { status: 404 });
  const seconds = Math.min(600, Math.max(1, Number(new URL(request.url).searchParams.get("seconds")) || 1));
  return new Response(silentWav(seconds), { headers: { "Content-Type": "audio/wav" } });
}
