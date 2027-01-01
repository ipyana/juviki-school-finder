/*
 * Two-step sign-in for super admins: after the password, a code sent by email or a backup code.
 * Better Auth's two-factor plugin does the checking. The rules here make sure nobody can turn it
 * on without having seen backup codes and received a code by email, so it can't lock them out.
 */
import { randomInt } from "node:crypto";

import type { ActivityAction } from "@juviki/core/activity";
import { getDb } from "@juviki/core/db.server";
import type { MailResult } from "@juviki/core/mail.server";
import { memberships, sessions, twoFactors, verifications } from "@juviki/core/schema";
import { BACKUP_CODE_COUNT, BACKUP_CODE_LETTERS, tidyBackupCode } from "@juviki/core/two-step";
import type { BetterAuthPlugin } from "better-auth";
import {
  APIError,
  createAuthMiddleware,
  getAuthoritativeSessionFromCtx,
  isAPIError,
} from "better-auth/api";
import { twoFactor } from "better-auth/plugins/two-factor";
import { and, eq, ne } from "drizzle-orm";

import { formatDateTime } from "@/lib/format";
import { logActivity } from "./activity.server";
import { getAuth } from "./auth.server";
import { portalUrl, sendEmail, sendEmailLater } from "./email.server";

const CODE_MINUTES = 10;
const TRUST_DAYS = 30;

/** Authenticator apps aren't offered, so their addresses are closed. */
export const TWO_STEP_DISABLED_PATHS = ["/two-factor/verify-totp", "/two-factor/get-totp-uri"];

function makeBackupCodes() {
  return Array.from({ length: BACKUP_CODE_COUNT }, () =>
    tidyBackupCode(
      Array.from(
        { length: 10 },
        () => BACKUP_CODE_LETTERS[randomInt(BACKUP_CODE_LETTERS.length)],
      ).join(""),
    ),
  );
}

/** How sending the code went, per request: the plugin itself doesn't pass on a failure. */
const codeEmails = new WeakMap<object, MailResult>();

export function twoStepPlugin() {
  return twoFactor({
    // Time to ask for a second code when the first is slow.
    twoFactorCookieMaxAge: 2 * CODE_MINUTES * 60,
    trustDeviceMaxAge: TRUST_DAYS * 24 * 60 * 60,
    otpOptions: {
      period: CODE_MINUTES,
      storeOTP: "hashed",
      sendOTP: async ({ user, otp }, ctx) => {
        const result = await sendEmail("one_time_code", user.email, {
          words: { name: user.name, minutes: String(CODE_MINUTES) },
          code: otp,
        });
        if (ctx) codeEmails.set(ctx.context, result);
      },
    },
    backupCodeOptions: { customBackupCodesGenerate: makeBackupCodes },
  });
}

const notAllowed = (code: string) => new APIError("FORBIDDEN", { code, message: code });

const beforeTwoStep = createAuthMiddleware(async (ctx) => {
  const session = await getAuthoritativeSessionFromCtx(ctx);
  if (ctx.path === "/two-factor/enable") {
    if (!session) throw new APIError("UNAUTHORIZED");
    const [role] = await getDb()
      .select({ id: memberships.id })
      .from(memberships)
      .where(and(eq(memberships.userId, session.user.id), eq(memberships.role, "super_admin")))
      .limit(1);
    if (!role) throw notAllowed("SUPER_ADMINS_ONLY");
    if (session.user["twoFactorEnabled"]) throw notAllowed("ALREADY_ON");
    // "otp" would turn it on at once, without backup codes or an email that arrived. This one
    // makes the backup codes and waits for a code.
    return { context: { body: { ...ctx.body, method: "totp" } } };
  }
  // Checking a code while signed in turns two-step sign-in on: backup codes must come first.
  if (session && !session.user["twoFactorEnabled"]) {
    const [started] = await getDb()
      .select({ id: twoFactors.id })
      .from(twoFactors)
      .where(eq(twoFactors.userId, session.user.id))
      .limit(1);
    if (!started) throw notAllowed("NOT_STARTED");
  }
  return;
});

const LOGGED: Record<string, ActivityAction> = {
  "/two-factor/verify-otp": "two_step_on",
  "/two-factor/disable": "two_step_off",
  "/two-factor/generate-backup-codes": "backup_codes_renewed",
  "/two-factor/verify-backup-code": "backup_code_used",
};

const afterTwoStep = createAuthMiddleware(async (ctx) => {
  if (isAPIError(ctx.context.returned)) return;
  if (ctx.path === "/two-factor/send-otp") {
    const sent = codeEmails.get(ctx.context);
    if (!sent?.ok) throw new APIError("BAD_GATEWAY", { code: "EMAIL_NOT_SENT" });
    return;
  }
  const action = LOGGED[ctx.path];
  const before = ctx.context.session;
  const after = ctx.context.newSession;
  const user = after?.user ?? before?.user;
  if (!action || !user) return;
  // An emailed code is checked at every sign-in; only the one that turned this on is logged.
  // A backup code is the other way round.
  if (action === "two_step_on" && (!before || !after)) return;
  if (action === "backup_code_used" && before) return;

  try {
    if (action === "two_step_on" && after)
      // Anyone still signed in elsewhere got there with the password alone.
      await getDb()
        .delete(sessions)
        .where(and(eq(sessions.userId, user.id), ne(sessions.token, after.session.token)));
    if (action === "two_step_off") {
      await forgetTrustedDevices(user.id);
      sendEmailLater("two_step_off", user.email, {
        words: { name: user.name, time: formatDateTime(new Date().toISOString()) },
        link: `${portalUrl()}/forgot-password`,
      });
    }
    const label =
      user.name && user.name !== user.email ? `${user.name} (${user.email})` : user.email;
    await getDb().transaction((tx) =>
      logActivity(tx, user, {
        school: null,
        action,
        kind: "user",
        key: user.id,
        label: { en: label, sw: label },
      }),
    );
  } catch (error) {
    // The change itself has been made, so don't report it as failed.
    console.error(`After ${action}:`, error);
  }
});

const GUARDED = [
  "/two-factor/enable",
  "/two-factor/send-otp",
  "/two-factor/verify-otp",
  "/two-factor/verify-backup-code",
];

/** The portal's own rules around the plugin. */
export const twoStepRules = {
  id: "juviki-two-step",
  hooks: {
    before: [{ matcher: (ctx) => GUARDED.includes(ctx.path ?? ""), handler: beforeTwoStep }],
    after: [
      {
        matcher: (ctx) => ctx.path?.startsWith("/two-factor/") ?? false,
        handler: afterTwoStep,
      },
    ],
  },
} satisfies BetterAuthPlugin;

/** Browsers that may skip the code must give one again, e.g. after a new password. */
export async function forgetTrustedDevices(userId: string) {
  await getDb().delete(verifications).where(eq(verifications.value, userId));
}

/** How many backup codes someone has left; 0 when they can't be read. */
export async function backupCodesLeft(userId: string): Promise<number> {
  try {
    const { backupCodes } = await getAuth().api.viewBackupCodes({ body: { userId } });
    return backupCodes.length;
  } catch (error) {
    console.error("Backup codes could not be read", error);
    return 0;
  }
}
