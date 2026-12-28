/**
 * One way to read and write data. The Supabase store is used when a project is
 * connected; the memory store holds fake data for demo mode and unit tests.
 * Authorization is done by the server code that calls the store. RLS is the
 * second line of defense against direct API calls.
 */
import type { Row, TableName } from "./types";

export type Where<T extends TableName> = { [K in keyof Row<T>]?: Row<T>[K] | readonly Row<T>[K][] | null };
export type Query<T extends TableName> = { where?: Where<T>; orderBy?: keyof Row<T> & string; desc?: boolean; limit?: number };
export type Insert<T extends TableName> = Partial<Row<T>>;

export type Store = {
  kind: "memory" | "supabase";
  /** Database functions. The memory store has none; callers do the work there. */
  rpc?(name: string, args: Record<string, unknown>): Promise<unknown>;
  find<T extends TableName>(table: T, query?: Query<T>): Promise<Row<T>[]>;
  insert<T extends TableName>(table: T, rows: Insert<T>[]): Promise<Row<T>[]>;
  update<T extends TableName>(table: T, where: Where<T>, patch: Partial<Row<T>>): Promise<Row<T>[]>;
  upsert<T extends TableName>(table: T, rows: Insert<T>[], conflict: (keyof Row<T> & string)[]): Promise<Row<T>[]>;
  remove<T extends TableName>(table: T, where: Where<T>): Promise<number>;
};

export async function findOne<T extends TableName>(store: Store, table: T, where: Where<T>): Promise<Row<T> | null> {
  const [row] = await store.find(table, { where, limit: 1 });
  return row ?? null;
}

/** Updates must change something; a silent no-op is how lesson publishing broke before. */
export async function updateOne<T extends TableName>(store: Store, table: T, where: Where<T>, patch: Partial<Row<T>>): Promise<Row<T>> {
  const rows = await store.update(table, where, patch);
  if (rows.length === 0) throw new Error(`Nothing was updated in ${table}.`);
  return rows[0];
}

export async function insertOne<T extends TableName>(store: Store, table: T, row: Insert<T>): Promise<Row<T>> {
  const [created] = await store.insert(table, [row]);
  return created;
}
