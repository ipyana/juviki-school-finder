/*
 * Two-step sign-in for super admins: after the password, a code sent by email (or by SMS, when
 * they ask for that and have confirmed a phone number) or a backup code.
 * Better Auth's two-factor plugin does the checking. The rules here make sure nobody can turn it
 * on without having seen backup codes and received a code by email, so it can't lock them out.
 */
import { randomInt } from "node:crypto";

import type { ActivityAction } from "@juviki/core/activity";
import { getDb } from "@juviki/core/db.server";
import { memberships, sessions, twoFactors, verifications } from "@juviki/core/schema";
import {
  BACKUP_CODE_COUNT,
  BACKUP_CODE_LETTERS,
  CODE_BY_HEADER,
  tidyBackupCode,
} from "@juviki/core/two-step";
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
import { confirmedPhone } from "./phones.server";
import { sendSms, smsConfigured } from "./sms-messages.server";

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

/** What the sign-in page is told about sending a code. */
interface CodeSent {
  problem: null | "EMAIL_NOT_SENT" | "SMS_NOT_SENT" | "SMS_UNCLEAR" | "SMS_TOO_MANY";
  /** The end of the phone number a code can be texted to; null when that isn't possible. */
  phoneEnd: string | null;
}

/** How sending the code went, per request: the plugin itself doesn't pass on a failure. */
const codesSent = new WeakMap<object, CodeSent>();

/**
 * Emails the code, or texts it when the person asked for that. Turning two-step sign-in on always
 * takes an emailed code, because email is the way in that everyone has.
 */
async function sendCode(
  user: { id: string; name: string; email: string; twoFactorEnabled?: unknown },
  code: string,
  by: string | null | undefined,
): Promise<CodeSent> {
  const minutes = String(CODE_MINUTES);
  const phone =
    user.twoFactorEnabled === true && (await smsConfigured())
      ? await confirmedPhone(user.id)
      : null;
  const phoneEnd = phone && phone.slice(-3);
  if (by === "sms") {
    if (!phone) return { problem: "SMS_NOT_SENT", phoneEnd };
    const sms = await sendSms("sign_in_code", { phone, userId: user.id }, { code, minutes });
    if (sms.ok) return { problem: null, phoneEnd };
    if (sms.problem === "unclear") return { problem: "SMS_UNCLEAR", phoneEnd };
    return { problem: sms.problem === "too-many" ? "SMS_TOO_MANY" : "SMS_NOT_SENT", phoneEnd };
  }
  const email = await sendEmail("one_time_code", user.email, {
    words: { name: user.name, minutes },
    code,
  });
  return { problem: email.ok ? null : "EMAIL_NOT_SENT", phoneEnd };
}

export function twoStepPlugin() {
  return twoFactor({
    // Time to ask for a second code when the first is slow.
    twoFactorCookieMaxAge: 2 * CODE_MINUTES * 60,
    trustDeviceMaxAge: TRUST_DAYS * 24 * 60 * 60,
    otpOptions: {
      period: CODE_MINUTES,
      storeOTP: "hashed",
      sendOTP: async ({ user, otp }, ctx) => {
        const sent = await sendCode(user, otp, ctx?.headers?.get(CODE_BY_HEADER));
        if (ctx) codesSent.set(ctx.context, sent);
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
    if (!(await twoStepStarted(session.user.id))) throw notAllowed("NOT_STARTED");
  }
  return;
});

const LOGGED: Record<string, ActivityAction> = {
  "/two-factor/verify-otp": "two_step_on",
  "/two-factor/disable": "two_step_off",
  "/two-factor/generate-backup-codes": "backup_codes_renewed",
  "/two-factor/verify-backup-code": "backup_code_used",
};

const afterSendCode = createAuthMiddleware(async (ctx) => {
  if (!isAPIError(ctx.context.returned)) {
    const sent = codesSent.get(ctx.context) ?? { problem: "EMAIL_NOT_SENT", phoneEnd: null };
    const { problem, phoneEnd } = sent;
    if (problem) throw new APIError("BAD_GATEWAY", { code: problem, phoneEnd });
    return ctx.json({ status: true, phoneEnd });
  }
  return;
});

const afterTwoStep = createAuthMiddleware(async (ctx) => {
  if (isAPIError(ctx.context.returned)) return;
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
      { matcher: (ctx) => ctx.path === "/two-factor/send-otp", handler: afterSendCode },
      { matcher: (ctx) => Object.hasOwn(LOGGED, ctx.path ?? ""), handler: afterTwoStep },
    ],
  },
} satisfies BetterAuthPlugin;

/** Browsers that may skip the code must give one again, e.g. after a new password. */
export async function forgetTrustedDevices(userId: string) {
  await getDb().delete(verifications).where(eq(verifications.value, userId));
}

/** Has someone been given backup codes? While two-step sign-in is off, they stopped halfway. */
export async function twoStepStarted(userId: string): Promise<boolean> {
  const [row] = await getDb()
    .select({ id: twoFactors.id })
    .from(twoFactors)
    .where(eq(twoFactors.userId, userId))
    .limit(1);
  return row !== undefined;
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
