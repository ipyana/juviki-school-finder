import { randomBytes } from "node:crypto";

import { authOptions } from "@juviki/core/auth-options";
import { getDb } from "@juviki/core/db.server";
import { betterAuth } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import { tanstackStartCookies } from "better-auth/tanstack-start";

import { formatDateTime } from "@/lib/format";
import { portalUrl, sendEmailLater } from "./email.server";
import { DEVICE_COOKIE, noteSignIn } from "./sign-in-alerts.server";

const RESET_MINUTES = 60;
/** Browsers keep a cookie for 400 days at most. */
const DEVICE_COOKIE_SECONDS = 400 * 24 * 60 * 60;

function tellPasswordChanged(user: { name: string; email: string }) {
  sendEmailLater("password_changed", user.email, {
    words: { name: user.name, time: formatDateTime(new Date().toISOString()) },
    link: `${portalUrl()}/forgot-password`,
  });
}

/** Emails people about changed passwords and about sign-ins from a browser new to them. */
const afterRequest = createAuthMiddleware(async (ctx) => {
  if (ctx.path === "/change-password") {
    const result = ctx.context.returned as { user?: { name: string; email: string } } | undefined;
    if (result?.user) tellPasswordChanged(result.user);
    return;
  }
  const signedIn = ctx.context.newSession;
  if (!ctx.path.startsWith("/sign-in/") || !signedIn) return;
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
      onPasswordReset: async ({ user }) => tellPasswordChanged(user),
    },
    // A copy of the database must not hold reset links that work.
    verification: { storeIdentifier: "hashed" },
    rateLimit: {
      ...options.rateLimit,
      // Stops someone filling a colleague's inbox with reset emails.
      customRules: { "/request-password-reset": { window: 15 * 60, max: 5 } },
    },
    hooks: { after: afterRequest },
    plugins: [tanstackStartCookies()],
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
