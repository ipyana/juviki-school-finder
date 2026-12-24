import type { BetterAuthOptions } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

import type { Db } from "./db/index.server";
import { accounts, sessions, users, verifications } from "./db/schema";
import { ROOT_DOMAIN } from "@/lib/site-host";

/** Every address the site is served from; sign-in requests from anywhere else are refused. */
export function trustedOrigins(): string[] {
  const extra = (process.env["TRUSTED_ORIGINS"] ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  const hosts = ["", "www.", "riverside.", "makambako.", "admin.", "apply."];
  return [...hosts.map((prefix) => `https://${prefix}${ROOT_DOMAIN}`), ...extra];
}

/** Login settings shared by the running site and the command-line scripts. */
export function authOptions(db: Db) {
  return {
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: { user: users, session: sessions, account: accounts, verification: verifications },
    }),
    secret: process.env["BETTER_AUTH_SECRET"],
    baseURL: process.env["BETTER_AUTH_URL"] ?? `https://${ROOT_DOMAIN}`,
    trustedOrigins: trustedOrigins(),
    // Staff accounts are made by a super admin (scripts/create-admin.ts now, invitations in
    // phase 2); nobody can sign themselves up.
    emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 8 },
    session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
    rateLimit: { enabled: true, storage: "memory" },
    telemetry: { enabled: false },
  } satisfies BetterAuthOptions;
}
