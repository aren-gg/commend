import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { config } from "@/lib/config";
import * as schema from "./schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

const globals = globalThis as unknown as { __commendDb?: Promise<Db> };

/** Postgres when DATABASE_URL is set; otherwise an embedded Postgres in .data/ for local development. */
export function db(): Promise<Db> {
  globals.__commendDb ??= connect().catch((error) => {
    globals.__commendDb = undefined;
    throw error;
  });
  return globals.__commendDb;
}

async function connect(): Promise<Db> {
  if (config.databaseUrl) {
    const [{ default: postgres }, { drizzle }] = await Promise.all([import("postgres"), import("drizzle-orm/postgres-js")]);
    // prepare: false keeps this compatible with pooled connections (Neon, PgBouncer).
    return drizzle(postgres(config.databaseUrl, { max: 3, idle_timeout: 20, prepare: false }), { schema }) as unknown as Db;
  }
  if (!config.isLive) throw new Error("No database is configured.");
  const [{ PGlite }, { drizzle }] = await Promise.all([import("@electric-sql/pglite"), import("drizzle-orm/pglite")]);
  const dir = process.env.PGLITE_DIR || path.join(process.cwd(), ".data", "postgres");
  if (!dir.startsWith("memory:")) await mkdir(path.dirname(dir), { recursive: true });
  const client = new PGlite(dir);
  await client.exec(await readFile(path.join(process.cwd(), "drizzle", "0001_init.sql"), "utf8"));
  return drizzle(client, { schema }) as unknown as Db;
}
