/**
 * Empties the local database and recreates every table. For your own computer only:
 * it refuses to run unless DATABASE_URL points at localhost.
 */
import postgres from "postgres";

const url = process.env["DATABASE_URL"];
if (!url) throw new Error("DATABASE_URL is not set");
const host = new URL(url).hostname;
if (!["localhost", "127.0.0.1", "::1"].includes(host)) {
  throw new Error(`Refusing to reset a database on ${host}; this is for local databases only.`);
}

const sql = postgres(url, { max: 1, onnotice: () => {} });
await sql.unsafe(
  "drop schema if exists drizzle cascade; drop schema public cascade; create schema public;",
);
await sql.end();
console.log("Local database emptied.");
process.exit(0);
