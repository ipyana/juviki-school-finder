/**
 * Turns two-step sign-in off for someone who can get neither the emailed code nor a backup code.
 * Their password still works and stays the same; they can turn it on again in the portal.
 *
 *   bun run admin:two-step-off -- --email you@example.com
 */
import { eq } from "drizzle-orm";
import { parseArgs } from "node:util";

import { getDb } from "../src/db/client.server";
import { activityLog, twoFactors, users, verifications } from "../src/db/schema";

const { values } = parseArgs({ options: { email: { type: "string" } } });
const email = values.email?.trim().toLowerCase();
if (!email) {
  console.error("Give --email.");
  process.exit(1);
}

const db = getDb();
const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
if (!user) {
  console.error(`Nobody has the email ${email}.`);
  process.exit(1);
}
if (!user.twoFactorEnabled) {
  console.log(`Two-step sign-in is already off for ${email}.`);
  process.exit(0);
}

await db.transaction(async (tx) => {
  await tx.update(users).set({ twoFactorEnabled: false }).where(eq(users.id, user.id));
  await tx.delete(twoFactors).where(eq(twoFactors.userId, user.id));
  // Browsers that were allowed to skip the code, and sign-ins waiting for one.
  await tx.delete(verifications).where(eq(verifications.value, user.id));
  const label = `${user.name} (${user.email})`;
  await tx.insert(activityLog).values({
    school: null,
    action: "two_step_off",
    kind: "user",
    key: user.id,
    label: { en: label, sw: label },
    actorName: "Server command",
    actorEmail: "admin:two-step-off",
  });
});
console.log(
  `Two-step sign-in is off for ${email}. Sign in with the password, then turn it on again.`,
);
process.exit(0);
