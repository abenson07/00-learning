import { managementQuery } from "../lib/test-db/push";
import { assertTestDatabase } from "../lib/test-db/guard";
import { seedSql } from "../lib/test-db/seed-sql";
import { buildSeed } from "../supabase/seed";

const ref = assertTestDatabase();
const token = process.env.SUPABASE_ACCESS_TOKEN;
if (!token) throw new Error("SUPABASE_ACCESS_TOKEN is not set.");
managementQuery(ref, token)(`begin;\n${seedSql(buildSeed(new Date()))}\ncommit;`).then(() => console.log("Seeded the test database."));
