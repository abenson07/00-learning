import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { assertTestDatabase } from "../lib/test-db/guard";
import { managementQuery, pushMigrations } from "../lib/test-db/push";

const ref = assertTestDatabase();
const token = process.env.SUPABASE_ACCESS_TOKEN;
if (!token) throw new Error("SUPABASE_ACCESS_TOKEN is not set.");
const dir = join(process.cwd(), "supabase/migrations");
const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).map((name) => ({ name, sql: readFileSync(join(dir, name), "utf8") }));
pushMigrations(managementQuery(ref, token), files).then((applied) => console.log(applied.length ? `Applied: ${applied.join(", ")}` : "Nothing to apply."));
