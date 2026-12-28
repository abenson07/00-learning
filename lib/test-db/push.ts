/** Applies migration files through the Supabase Management API, recording each one. */
export type Query = (sql: string) => Promise<Record<string, unknown>[]>;

export async function pushMigrations(query: Query, files: { name: string; sql: string }[]): Promise<string[]> {
  await query("create table if not exists public.applied_migrations (name text primary key, applied_at timestamptz not null default now()); alter table public.applied_migrations enable row level security;");
  const done = new Set((await query("select name from public.applied_migrations")).map((r) => r.name));
  const applied: string[] = [];
  for (const file of [...files].sort((a, b) => a.name.localeCompare(b.name))) {
    if (done.has(file.name)) continue;
    if (!/^[\w.-]+$/.test(file.name)) throw new Error(`Unexpected file name: ${file.name}`);
    // One transaction per file, so a failure leaves nothing half applied and stops the run.
    await query(`begin;\n${file.sql}\n;insert into public.applied_migrations (name) values ('${file.name}');\ncommit;`);
    applied.push(file.name);
  }
  return applied;
}

export function managementQuery(ref: string, token: string, send: typeof fetch = fetch): Query {
  return async (sql) => {
    const response = await send(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ query: sql }),
    });
    if (!response.ok) throw new Error(`Supabase answered ${response.status}: ${(await response.text()).slice(0, 300)}`);
    return (await response.json()) as Record<string, unknown>[];
  };
}
