import { spawnSync } from "node:child_process";

import { assertTestDatabaseUrl } from "../lib/test-db/guard";

if (!process.env.TEST_DATABASE_URL) {
  console.log("skipped, no test database (set APP_ENV=test, TEST_DATABASE_URL and TEST_SUPABASE_PROJECT_REF)");
  process.exit(0);
}
assertTestDatabaseUrl();
const run = spawnSync("npx", ["vitest", "run", "--config", "vitest.db.config.ts"], { stdio: "inherit" });
process.exit(run.status ?? 1);
