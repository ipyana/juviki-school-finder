import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./schema";

function createDb() {
  const url = process.env["DATABASE_URL"];
  if (!url) throw new Error("DATABASE_URL is not set. See .env.example.");
  const client = postgres(url, { max: Number(process.env["DATABASE_POOL_SIZE"] ?? 10) });
  return drizzle(client, { schema, casing: "snake_case" });
}

export type Db = ReturnType<typeof createDb>;

let instance: Db | undefined;

/** The one database connection pool, opened on first use. Server code only. */
export function getDb(): Db {
  instance ??= createDb();
  return instance;
}

export { schema };
