/*
 * Staff phone numbers. A number counts only after a code sent to it by SMS was typed back, and
 * every change needs the password: a confirmed number can receive sign-in codes.
 */
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

import { accountDetails } from "@juviki/core/email-templates";
import { getDb } from "@juviki/core/db.server";
import { userPhones } from "@juviki/core/schema";
import type { Text } from "@juviki/core/site-content/fields";
import { showSmsNumber } from "@juviki/core/sms";
import { getRequest } from "@tanstack/react-start/server";
import { isAPIError } from "better-auth/api";
import { and, eq, gt, isNotNull, lt, sql } from "drizzle-orm";

import { formatDateTime } from "@/lib/format";
import { logActivity } from "./activity.server";
import { getAuth } from "./auth.server";
import { portalUrl, sendEmailLater } from "./email.server";
import type { CurrentUser } from "./session.server";
import { sendSms, type SmsSent } from "./sms-messages.server";

const CODE_MINUTES = 10;
const CODE_TRIES = 5;

export type PhoneProblem =
  Extract<SmsSent, { ok: false }>["problem"] | "password" | "too-many-passwords" | "same" | "code";

/** The number that SMS for this person go to, or null. */
export async function confirmedPhone(userId: string): Promise<string | null> {
  const [row] = await getDb()
    .select({ phone: userPhones.phone })
    .from(userPhones)
    .where(eq(userPhones.userId, userId))
    .limit(1);
  return row?.phone ?? null;
}

/** Wrong passwords per person, so that a borrowed session can't be used to guess one. */
const wrong = new Map<string, { n: number; until: number }>();

async function passwordProblem(actor: CurrentUser, password: string): Promise<PhoneProblem | null> {
  const before = wrong.get(actor.id);
  const now = Date.now();
  const tries = before && before.until > now ? before : { n: 0, until: now + 15 * 60 * 1000 };
  if (tries.n >= 5) return "too-many-passwords";
  // Counted before checking, so that many at once don't all get through.
  tries.n++;
  wrong.set(actor.id, tries);
  try {
    await getAuth().api.verifyPassword({ body: { password }, headers: getRequest().headers });
  } catch (error) {
    if (isAPIError(error)) return "password";
    throw error;
  }
  wrong.delete(actor.id);
  return null;
}

/** Six digits are quickly guessed from a plain hash, so it is made with the server's secret. */
const hashCode = (userId: string, phone: string, code: string) =>
  createHmac("sha256", process.env["BETTER_AUTH_SECRET"] ?? "")
    .update(`phone-code:${userId}:${phone}:${code}`)
    .digest();

/** Texts a code to a new number. The number used until now stays until the code is typed back. */
export async function startPhone(
  actor: CurrentUser,
  input: { phone: string; password: string },
): Promise<PhoneProblem | null> {
  const problem = await passwordProblem(actor, input.password);
  if (problem) return problem;
  if ((await confirmedPhone(actor.id)) === input.phone) return "same";
  const code = String(randomInt(1_000_000)).padStart(6, "0");
  const sent = await sendSms(
    "phone_code",
    { phone: input.phone, userId: actor.id },
    { code, minutes: String(CODE_MINUTES) },
  );
  // Without a clear answer it may still arrive, so the code is kept for that case too.
  if (sent.ok || sent.problem === "unclear") {
    const pending = {
      newPhone: input.phone,
      codeHash: hashCode(actor.id, input.phone, code).toString("hex"),
      codeExpiresAt: new Date(Date.now() + CODE_MINUTES * 60 * 1000),
      codeTries: 0,
    };
    await getDb()
      .insert(userPhones)
      .values({ userId: actor.id, ...pending })
      .onConflictDoUpdate({ target: userPhones.userId, set: pending });
  }
  return sent.ok ? null : sent.problem;
}

export async function confirmPhone(actor: CurrentUser, code: string): Promise<PhoneProblem | null> {
  const t = userPhones;
  // Counts the try first, so that many at once can't guess past the limit.
  const [row] = await getDb()
    .update(t)
    .set({ codeTries: sql`${t.codeTries} + 1` })
    .where(
      and(
        eq(t.userId, actor.id),
        isNotNull(t.newPhone),
        gt(t.codeExpiresAt, new Date()),
        lt(t.codeTries, CODE_TRIES),
      ),
    )
    .returning();
  if (!row?.newPhone || !row.codeHash) return "code";
  const phone = row.newPhone;
  if (!timingSafeEqual(Buffer.from(row.codeHash, "hex"), hashCode(actor.id, phone, code)))
    return "code";
  const saved = await change(actor, phone, row.phone, row.codeHash);
  return saved ? null : "code";
}

export async function removePhone(
  actor: CurrentUser,
  password: string,
): Promise<PhoneProblem | null> {
  const problem = await passwordProblem(actor, password);
  if (problem) return problem;
  const old = await confirmedPhone(actor.id);
  if (old) await change(actor, null, old, null);
  return null;
}

/** The activity log only needs to tell numbers apart. */
const hidden = (phone: string | null) => phone && `••• ${phone.slice(-3)}`;

async function change(
  actor: CurrentUser,
  phone: string | null,
  old: string | null,
  codeHash: string | null,
): Promise<boolean> {
  const t = userPhones;
  const done = await getDb().transaction(async (tx) => {
    const rows = phone
      ? await tx
          .update(t)
          .set({ phone, newPhone: null, codeHash: null, codeExpiresAt: null, codeTries: 0 })
          .where(and(eq(t.userId, actor.id), eq(t.codeHash, codeHash ?? "")))
          .returning({ id: t.userId })
      : await tx.delete(t).where(eq(t.userId, actor.id)).returning({ id: t.userId });
    if (rows.length === 0) return false;
    const label =
      actor.name && actor.name !== actor.email ? `${actor.name} (${actor.email})` : actor.email;
    await logActivity(tx, actor, {
      school: null,
      action: phone ? "phone_confirmed" : "phone_removed",
      kind: "user",
      key: actor.id,
      label: { en: label, sw: label },
      changes: [{ path: ["phone"], before: hidden(old), after: hidden(phone) }],
    });
    return true;
  });
  if (!done) return false;
  const what: Text = phone
    ? { en: "New phone number", sw: "Namba mpya ya simu" }
    : { en: "Phone number removed", sw: "Namba ya simu imeondolewa" };
  const shown = showSmsNumber(phone ?? old ?? "");
  tellAccountChanged(actor, actor, what, { en: shown, sw: shown });
  return true;
}

/** Emails someone that their role or phone number changed. */
export function tellAccountChanged(
  person: { name: string; email: string },
  by: { name: string; email: string },
  change: Text,
  value: Text,
) {
  sendEmailLater("account_changed", person.email, {
    words: { name: person.name },
    link: `${portalUrl()}/settings/account`,
    details: accountDetails({
      change,
      value,
      by: by.name || by.email,
      time: formatDateTime(new Date().toISOString()),
    }),
  });
}
