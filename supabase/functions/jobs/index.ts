// Scheduled from Supabase: calls the app's job endpoints with the shared secret.
// Set APP_URL and CRON_SECRET as function secrets, then schedule with ?job=access or ?job=guides.
declare const Deno: { env: { get(name: string): string | undefined }; serve(handler: (request: Request) => Promise<Response>): void };

Deno.serve(async (request) => {
  const job = new URL(request.url).searchParams.get("job");
  if (job !== "access" && job !== "guides") return new Response("unknown job", { status: 400 });
  const secret = Deno.env.get("CRON_SECRET");
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return new Response("unauthorized", { status: 401 });
  const response = await fetch(`${Deno.env.get("APP_URL")}/api/jobs/${job}`, { headers: { authorization: `Bearer ${secret}` } });
  return new Response(await response.text(), { status: response.status });
});
