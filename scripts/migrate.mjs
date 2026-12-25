// Creates the tables in DATABASE_URL. Safe to run again.
import { readFile } from "node:fs/promises";
import postgres from "postgres";

for (const file of [".env.local", ".env"]) {
  try { process.loadEnvFile(file); } catch { /* file not there */ }
}
if (!process.env.DATABASE_URL) {
  console.error("Set DATABASE_URL first. Local development without it needs no migration.");
  process.exit(1);
}
const sql = postgres(process.env.DATABASE_URL, { max: 1, onnotice: () => {} });
await sql.unsafe(await readFile(new URL("../drizzle/0001_init.sql", import.meta.url), "utf8"));
await sql.end();
console.log("Database is ready.");
