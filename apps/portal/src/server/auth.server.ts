import { randomBytes } from "node:crypto";

import { authOptions } from "@juviki/core/auth-options";
import { getDb } from "@juviki/core/db.server";
import { betterAuth, type BetterAuthPlugin } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import { tanstackStartCookies } from "better-auth/tanstack-start";

import { formatDateTime } from "@/lib/format";
import { portalUrl, sendEmailLater } from "./email.server";
import { confirmedPhone } from "./phones.server";
import { DEVICE_COOKIE, noteSignIn } from "./sign-in-alerts.server";
import { sendSms } from "./sms-messages.server";
import {
  forgetTrustedDevices,
  TWO_STEP_DISABLED_PATHS,
  twoStepPlugin,
  twoStepRules,
} from "./two-step.server";

const RESET_MINUTES = 60;
/** Browsers keep a cookie for 400 days at most. */
const DEVICE_COOKIE_SECONDS = 400 * 24 * 60 * 60;

function tellPasswordChanged(user: { id: string; name: string; email: string }) {
  sendEmailLater("password_changed", user.email, {
    words: { name: user.name, time: formatDateTime(new Date().toISOString()) },
    link: `${portalUrl()}/forgot-password`,
  });
  textPasswordChanged(user.id).catch((error: unknown) =>
    console.error("SMS could not be sent", error),
  );
}

/** As well as the email: whoever took over an account may be reading its email too. */
async function textPasswordChanged(userId: string) {
  const phone = await confirmedPhone(userId);
  if (phone) await sendSms("password_changed", { phone, userId }, {});
}

/** Tells people about changed passwords and about sign-ins from a browser new to them. */
const afterRequest = createAuthMiddleware(async (ctx) => {
  if (ctx.path === "/change-password") {
    const result = ctx.context.returned as
      { user?: { id: string; name: string; email: string } } | undefined;
    if (!result?.user) return;
    await forgetTrustedDevices(result.user.id);
    tellPasswordChanged(result.user);
    return;
  }
  // Empty while the second step is still to come. With a session already there, a code was
  // checked for someone who is signed in, which is not a sign-in.
  const signedIn = ctx.context.newSession;
  if (!signedIn || (!ctx.path.startsWith("/sign-in/") && ctx.context.session)) return;
  try {
    const token = ctx.getCookie(DEVICE_COOKIE) || randomBytes(32).toString("base64url");
    ctx.setCookie(DEVICE_COOKIE, token, {
      httpOnly: true,
      secure: portalUrl().startsWith("https:"),
      sameSite: "lax",
      path: "/",
      maxAge: DEVICE_COOKIE_SECONDS,
    });
    await noteSignIn({
      user: signedIn.user,
      deviceToken: token,
      ip: signedIn.session.ipAddress || null,
      headers: ctx.headers ?? new Headers(),
    });
  } catch (error) {
    // Nobody should be kept out because an alert went wrong.
    console.error("Sign-in could not be noted", error);
  }
});

const SIGN_IN_PATHS = [
  "/sign-in/email",
  "/two-factor/verify-otp",
  "/two-factor/verify-backup-code",
];

/** A plugin only so that it runs after two-step sign-in has decided whether someone is in yet. */
const signInNotes = {
  id: "juviki-sign-in-notes",
  hooks: {
    after: [
      {
        matcher: (ctx) => ctx.path === "/change-password" || SIGN_IN_PATHS.includes(ctx.path ?? ""),
        handler: afterRequest,
      },
    ],
  },
} satisfies BetterAuthPlugin;

function createAuth() {
  const options = authOptions(getDb());
  return betterAuth({
    ...options,
    emailAndPassword: {
      ...options.emailAndPassword,
      resetPasswordTokenExpiresIn: RESET_MINUTES * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, token }) => {
        sendEmailLater("password_reset", user.email, {
          words: { name: user.name, minutes: String(RESET_MINUTES) },
          link: `${portalUrl()}/reset-password/${token}`,
        });
      },
      onPasswordReset: async ({ user }) => {
        await forgetTrustedDevices(user.id);
        tellPasswordChanged(user);
      },
    },
    // A copy of the database must not hold reset links that work.
    verification: { storeIdentifier: "hashed" },
    rateLimit: {
      ...options.rateLimit,
      // Stops someone filling a colleague's inbox with reset emails or codes. SMS codes also have
      // limits of their own (sms-messages.server.ts).
      customRules: {
        "/request-password-reset": { window: 15 * 60, max: 5 },
        "/two-factor/send-otp": { window: 15 * 60, max: 6 },
      },
    },
    disabledPaths: TWO_STEP_DISABLED_PATHS,
    // The order matters: two-step sign-in first, the cookies last.
    plugins: [twoStepPlugin(), twoStepRules, signInNotes, tanstackStartCookies()],
  });
}

let instance: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  instance ??= createAuth();
  return instance;
}

/** Makes a staff login with a password (used when someone accepts an invitation). */
export async function createCredentialUser(input: {
  email: string;
  name: string;
  password: string;
}) {
  const ctx = await getAuth().$context;
  const hash = await ctx.password.hash(input.password);
  const user = await ctx.internalAdapter.createUser(
    { email: input.email, name: input.name, emailVerified: true },
    { method: "admin" },
  );
  await ctx.internalAdapter.linkAccount({
    userId: user.id,
    providerId: "credential",
    accountId: user.id,
    password: hash,
  });
  return user.id;
}
