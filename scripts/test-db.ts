import { spawnSync } from "node:child_process";

import { assertTestDatabase, testDatabaseConfigured } from "../lib/test-db/guard";

if (!testDatabaseConfigured()) {
  console.log("skipped, no test database (set NEXT_PUBLIC_SUPABASE_URL, TEST_SUPABASE_PROJECT_REF and the keys)");
  process.exit(0);
}
assertTestDatabase();
const run = spawnSync("npx", ["vitest", "run", "--config", "vitest.db.config.ts"], { stdio: "inherit" });
process.exit(run.status ?? 1);
