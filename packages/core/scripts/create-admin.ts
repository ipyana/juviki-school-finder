/**
 * Creates a super admin, or resets their password if the email already exists.
 *
 *   bun run admin:create -- --email you@example.com --name "Your Name" --password '...'
 *
 * Staff are invited from the portal; this script is for the first super admin and for resetting a
 * password by hand.
 */
import { betterAuth } from "better-auth";
import { and, eq, isNull } from "drizzle-orm";
import { parseArgs } from "node:util";

import { authOptions } from "../src/auth-options";
import { getDb } from "../src/db/client.server";
import { memberships, users } from "../src/db/schema";

const { values } = parseArgs({
  options: {
    email: { type: "string" },
    name: { type: "string" },
    password: { type: "string" },
  },
});
const email = values.email?.trim().toLowerCase();
const password = values.password ?? "";
if (!email || password.length < 8) {
  console.error("Give --email and a --password of at least 8 characters.");
  process.exit(1);
}

const db = getDb();
const ctx = await betterAuth(authOptions(db)).$context;
const hash = await ctx.password.hash(password);

let [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
if (user) {
  await ctx.internalAdapter.updatePassword(user.id, hash);
  console.log(`Password updated for ${email}.`);
} else {
  const created = await ctx.internalAdapter.createUser(
    {
      email,
      name: values.name?.trim() || email,
      emailVerified: true,
    },
    { method: "admin" },
  );
  await ctx.internalAdapter.linkAccount({
    userId: created.id,
    providerId: "credential",
    accountId: created.id,
    password: hash,
  });
  [user] = await db.select().from(users).where(eq(users.id, created.id)).limit(1);
  console.log(`Created ${email}.`);
}

const existing = await db
  .select()
  .from(memberships)
  .where(
    and(
      eq(memberships.userId, user!.id),
      eq(memberships.role, "super_admin"),
      isNull(memberships.school),
    ),
  );
if (existing.length === 0) {
  await db.insert(memberships).values({ userId: user!.id, school: null, role: "super_admin" });
  console.log(`${email} is now a super admin.`);
}
process.exit(0);
