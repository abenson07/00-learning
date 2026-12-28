import { randomUUID } from "node:crypto";
import pg from "pg";

import { assertTestDatabaseUrl } from "@/lib/test-db/guard";

export type Db = {
  query: <T extends pg.QueryResultRow = pg.QueryResultRow>(sql: string, params?: unknown[]) => Promise<pg.QueryResult<T>>;
  createUser: (role?: "learner" | "admin") => Promise<string>;
  /** Run the following queries as a signed-in user, subject to RLS. */
  as: (userId: string | null) => Promise<void>;
  /** Back to the owner, which bypasses RLS. */
  asOwner: () => Promise<void>;
  /** Runs a statement expected to fail and keeps the transaction usable. */
  refused: (sql: string, params?: unknown[]) => Promise<string>;
};

/** Everything happens inside one transaction that is always rolled back. */
export async function withDb(fn: (db: Db) => Promise<void>): Promise<void> {
  const connectionString = assertTestDatabaseUrl();
  const client = new pg.Client({ connectionString });
  await client.connect();
  const query: Db["query"] = (sql, params) => client.query(sql, params);
  const asOwner = async () => {
    await client.query("reset role");
  };
  const db: Db = {
    query,
    asOwner,
    async createUser(role = "learner") {
      await asOwner();
      const id = randomUUID();
      await client.query("insert into auth.users (id, email) values ($1, $2)", [id, `${id}@example.com`]);
      if (role === "admin") await client.query("update public.profiles set role = 'admin' where id = $1", [id]);
      return id;
    },
    async as(userId) {
      await asOwner();
      await client.query("select set_config('request.jwt.claim.sub', $1, true), set_config('request.jwt.claims', $2, true)", [
        userId ?? "",
        userId ? JSON.stringify({ sub: userId, role: "authenticated" }) : "{}",
      ]);
      await client.query(`set local role ${userId ? "authenticated" : "anon"}`);
    },
    async refused(sql, params) {
      await client.query("savepoint s");
      try {
        await client.query(sql, params);
      } catch (error) {
        await client.query("rollback to savepoint s");
        return (error as Error).message;
      }
      await client.query("release savepoint s");
      throw new Error(`Expected to be refused: ${sql}`);
    },
  };
  try {
    await client.query("begin");
    await fn(db);
  } finally {
    await client.query("rollback").catch(() => {});
    await client.end();
  }
}
