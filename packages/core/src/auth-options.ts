import type { BetterAuthOptions } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

import type { Db } from "./db/client.server";
import { accounts, sessions, twoFactors, users, verifications } from "./db/schema";
import { ROOT_DOMAIN } from "./schools";

/** Every address the site is served from; sign-in requests from anywhere else are refused. */
export function trustedOrigins(): string[] {
  const extra = (process.env["TRUSTED_ORIGINS"] ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  const hosts = ["", "www.", "riverside.", "juviki.", "portal.", "admin.", "apply."];
  return [...hosts.map((prefix) => `https://${prefix}${ROOT_DOMAIN}`), ...extra];
}

/** Login settings shared by the portal and the command-line scripts. */
export function authOptions(db: Db) {
  return {
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: {
        user: users,
        session: sessions,
        account: accounts,
        verification: verifications,
        twoFactor: twoFactors,
      },
    }),
    secret: process.env["BETTER_AUTH_SECRET"],
    // Staff sign in on the portal.
    baseURL: process.env["PORTAL_URL"] ?? `https://portal.${ROOT_DOMAIN}`,
    trustedOrigins: trustedOrigins(),
    // Staff join by invitation from the portal (or scripts/create-admin.ts for the first super
    // admin); nobody can sign themselves up.
    emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 8 },
    session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
    rateLimit: { enabled: true, storage: "memory" },
    telemetry: { enabled: false },
  } satisfies BetterAuthOptions;
}
