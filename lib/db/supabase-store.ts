import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Insert, Query, Store, Where } from "./store";
import type { Row, TableName } from "./types";

const PAGE = 1000;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function filter<Q extends { eq: any; in: any; is: any }>(builder: Q, where: object | undefined): Q {
  let q = builder;
  for (const [key, value] of Object.entries(where ?? {})) {
    if (value === undefined) continue;
    q = Array.isArray(value) ? q.in(key, value) : value === null ? q.is(key, null) : q.eq(key, value);
  }
  return q;
}

function unwrap<V>({ data, error }: { data: V; error: { message: string } | null }, what: string): V {
  if (error) throw new Error(`${what}: ${error.message}`);
  return data;
}

export function createSupabaseStore(client: SupabaseClient): Store {
  return {
    kind: "supabase",
    async rpc(name, args) {
      const { data, error } = await client.rpc(name, args);
      if (error) throw error;
      return data;
    },
    async find<T extends TableName>(table: T, query: Query<T> = {}) {
      const out: Row<T>[] = [];
      for (let from = 0; ; from += PAGE) {
        let q = filter(client.from(table).select("*"), query.where);
        if (query.orderBy) q = q.order(query.orderBy, { ascending: !query.desc });
        const size = Math.min(PAGE, (query.limit ?? Infinity) - out.length);
        const rows = unwrap(await q.range(from, from + size - 1), `read ${table}`) as Row<T>[];
        out.push(...rows);
        if (rows.length < size || out.length >= (query.limit ?? Infinity)) return out;
      }
    },
    async insert<T extends TableName>(table: T, rows: Insert<T>[]) {
      if (rows.length === 0) return [];
      return unwrap(await client.from(table).insert(rows as never).select(), `insert ${table}`) as unknown as Row<T>[];
    },
    async update<T extends TableName>(table: T, where: Where<T>, patch: Partial<Row<T>>) {
      return unwrap(await filter(client.from(table).update(patch as never), where).select(), `update ${table}`) as unknown as Row<T>[];
    },
    async upsert<T extends TableName>(table: T, rows: Insert<T>[], conflict: (keyof Row<T> & string)[]) {
      if (rows.length === 0) return [];
      return unwrap(
        await client.from(table).upsert(rows as never, { onConflict: conflict.join(",") }).select(),
        `upsert ${table}`,
      ) as unknown as Row<T>[];
    },
    async remove<T extends TableName>(table: T, where: Where<T>) {
      if (Object.keys(where).length === 0) throw new Error(`Refusing to delete every row in ${table}.`);
      return (unwrap(await filter(client.from(table).delete(), where).select(), `delete ${table}`) as unknown[]).length;
    },
  };
}
