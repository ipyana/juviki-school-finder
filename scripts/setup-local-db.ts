/**
 * Creates the database user and database named in DATABASE_URL on a PostgreSQL running directly
 * on this computer (Postgres.app or Homebrew), then you run the migrations. No Docker needed.
 *
 * It signs in to PostgreSQL as your own computer user, which Postgres.app and Homebrew allow by
 * default. Set ADMIN_DATABASE_URL if yours needs something else. Safe to run again.
 */
import os from "node:os";
import postgres from "postgres";

const url = process.env["DATABASE_URL"];
if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env first.");

const target = new URL(url);
const user = decodeURIComponent(target.username);
const password = decodeURIComponent(target.password);
const database = target.pathname.slice(1);
const port = target.port || "5432";

const safeName = /^[a-z_][a-z0-9_]*$/;
if (!safeName.test(user) || !safeName.test(database)) {
  throw new Error("Use only lowercase letters, digits and _ for the database user and name.");
}

const adminUrl =
  process.env["ADMIN_DATABASE_URL"] ??
  `postgres://${encodeURIComponent(os.userInfo().username)}@${target.hostname}:${port}/postgres`;

const admin = postgres(adminUrl, { max: 1, onnotice: () => {} });
try {
  const quotedPassword = password.replaceAll("'", "''");
  const [role] = await admin`select 1 from pg_roles where rolname = ${user}`;
  if (role) {
    await admin.unsafe(`alter role ${user} with login password '${quotedPassword}'`);
    console.log(`Database user "${user}" already exists; password updated.`);
  } else {
    await admin.unsafe(`create role ${user} with login password '${quotedPassword}'`);
    console.log(`Created database user "${user}".`);
  }

  const [db] = await admin`select 1 from pg_database where datname = ${database}`;
  if (db) {
    console.log(`Database "${database}" already exists.`);
  } else {
    await admin.unsafe(`create database ${database} owner ${user}`);
    console.log(`Created database "${database}".`);
  }
} catch (error) {
  console.error(
    `Could not reach PostgreSQL at ${target.hostname}:${port}. Is Postgres.app (or "brew services start postgresql@17") running?`,
  );
  throw error;
} finally {
  await admin.end();
}
process.exit(0);
