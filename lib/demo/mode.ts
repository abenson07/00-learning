type Env = Record<string, string | undefined>;

/**
 * Demo mode runs the whole app on fake data held in memory. It is safe wherever it is on,
 * because it never opens a database connection.
 */
export function isDemoMode(env: Env = process.env): boolean {
  if (env.DEMO_MODE === "1") return true;
  if (env.DEMO_MODE === "0") return false;
  const connected = Boolean(
    (env.NEXT_PUBLIC_SUPABASE_URL || env.SUPABASE_URL) &&
      (env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY),
  );
  return !connected || env.VERCEL_ENV === "preview";
}

export const DEMO_COOKIE = "demo_user";
