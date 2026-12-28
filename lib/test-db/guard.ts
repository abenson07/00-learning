/**
 * The only database that tests, seeds and scenarios may touch is the hosted test
 * project. Every script calls assertTestDatabase() before doing anything.
 */
type Env = Record<string, string | undefined>;

export function projectRefFromUrl(url: string | undefined): string | null {
  if (!url) return null;
  try {
    const { hostname } = new URL(url);
    const [ref, ...rest] = hostname.split(".");
    if (hostname === "localhost" || hostname === "127.0.0.1") return "local";
    return rest.join(".") === "supabase.co" ? ref : null;
  } catch {
    return null;
  }
}

export function testDatabaseConfigured(env: Env = process.env): boolean {
  return Boolean(
    env.NEXT_PUBLIC_SUPABASE_URL && env.TEST_SUPABASE_PROJECT_REF && env.SUPABASE_SERVICE_ROLE_KEY,
  );
}

export function assertTestDatabase(env: Env = process.env): string {
  if (env.APP_ENV !== "test") {
    throw new Error("Refusing to run: APP_ENV must be 'test' to change a database.");
  }
  const ref = projectRefFromUrl(env.NEXT_PUBLIC_SUPABASE_URL);
  if (!ref || ref !== env.TEST_SUPABASE_PROJECT_REF) {
    throw new Error("Refusing to run: the Supabase URL does not match TEST_SUPABASE_PROJECT_REF.");
  }
  return ref;
}

/** For direct Postgres tests: localhost, or a connection string that names the test project. */
export function assertTestDatabaseUrl(env: Env = process.env): string {
  if (env.APP_ENV !== "test") throw new Error("Refusing to run: APP_ENV must be 'test' to change a database.");
  const url = env.TEST_DATABASE_URL;
  if (!url) throw new Error("TEST_DATABASE_URL is not set.");
  const { hostname, username } = new URL(url);
  const local = hostname === "localhost" || hostname === "127.0.0.1";
  const ref = env.TEST_SUPABASE_PROJECT_REF;
  if (local || (ref && (hostname === `db.${ref}.supabase.co` || username === `postgres.${ref}`))) return url;
  throw new Error("Refusing to run: TEST_DATABASE_URL is not the test project.");
}
