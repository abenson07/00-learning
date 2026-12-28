/** Shared start-up for scripts: only ever the test project. */
import { createClient } from "@supabase/supabase-js";

import { createSupabaseStore } from "../lib/db/supabase-store";
import { assertTestDatabase } from "../lib/test-db/guard";

export function testStore() {
  assertTestDatabase();
  return createSupabaseStore(createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } }));
}
