/*
 * The one way the portal sends its SMS, and their wording. An SMS is always an extra: whoever
 * calls this must still work, by email or otherwise, when none goes out.
 */
import { listChanges } from "@juviki/core/activity";
import { getDb } from "@juviki/core/db.server";
import { smsProviders, smsSends, smsTemplates } from "@juviki/core/schema";
import { renderSms, SMS_KEYS, SMS_TEMPLATES, type SmsKey } from "@juviki/core/sms-templates";
import { sendSmsThrough, type SmsProblem } from "@juviki/core/sms.server";
import { and, count, eq, gt, lt, or, sql } from "drizzle-orm";

import { logActivity } from "./activity.server";
import { requireSuperAdmin } from "./email.server";
import type { CurrentUser } from "./session.server";

/* ---------- Wording ---------- */

export async function listSmsTemplates(actor: CurrentUser) {
  requireSuperAdmin(actor);
  const rows = await getDb().select().from(smsTemplates);
  return {
    templates: SMS_KEYS.map((key) => {
      const row = rows.find((r) => r.key === key);
      return {
        key,
        content: row?.content ?? SMS_TEMPLATES[key].content,
        changed_at: row?.updatedAt.toISOString() ?? null,
      };
    }),
  };
}

async function wording(key: SmsKey): Promise<string> {
  const [row] = await getDb()
    .select({ content: smsTemplates.content })
    .from(smsTemplates)
    .where(eq(smsTemplates.key, key))
    .limit(1);
  return row?.content ?? SMS_TEMPLATES[key].content;
}

/** Saves changed wording; null goes back to the built-in wording. */
export async function saveSmsTemplate(actor: CurrentUser, key: SmsKey, content: string | null) {
  requireSuperAdmin(actor);
  const changes = listChanges(
    { text: await wording(key) },
    { text: content ?? SMS_TEMPLATES[key].content },
  );
  if (content !== null && changes.length === 0) return;
  await getDb().transaction(async (tx) => {
    if (content === null) {
      await tx.delete(smsTemplates).where(eq(smsTemplates.key, key));
    } else {
      await tx
        .insert(smsTemplates)
        .values({ key, content })
        .onConflictDoUpdate({
          target: smsTemplates.key,
          set: { content, updatedAt: new Date() },
        });
    }
    await logActivity(tx, actor, {
      school: null,
      action: content === null ? "sms_template_reset" : "sms_template_changed",
      kind: "sms_template",
      key,
      label: SMS_TEMPLATES[key].name,
      changes,
    });
  });
}

/* ---------- Sending ---------- */

const HOUR = 60 * 60 * 1000;
/** Of one kind of SMS. Each costs money, and someone could ask for them on purpose. */
const LIMITS = { personPerHour: 5, personPerDay: 10, everyonePerDay: 100 };
const KEEP_DAYS = 90;

export type SmsSent =
  { ok: true } | { ok: false; problem: SmsProblem | "no-provider" | "too-many" };

const activeProvider = async () =>
  (await getDb().select().from(smsProviders).where(eq(smsProviders.isActive, true)).limit(1))[0];

export const smsConfigured = async () => (await activeProvider()) !== undefined;

/** Writes down that an SMS is about to go out, or returns null when there have been too many. */
async function reserve(template: SmsKey, phone: string, userId: string | null) {
  return getDb().transaction(async (tx) => {
    // One at a time, so that several requests at once can't all slip under a limit.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('sms_sends'))`);
    const t = smsSends;
    await tx.delete(t).where(lt(t.createdAt, new Date(Date.now() - KEEP_DAYS * 24 * HOUR)));
    const sent = async (hours: number, whose: "person" | "everyone") => {
      const [row] = await tx
        .select({ n: count() })
        .from(t)
        .where(
          and(
            eq(t.template, template),
            gt(t.createdAt, new Date(Date.now() - hours * HOUR)),
            whose === "person"
              ? or(eq(t.phone, phone), userId ? eq(t.userId, userId) : undefined)
              : undefined,
          ),
        );
      return row?.n ?? 0;
    };
    if (
      (await sent(1, "person")) >= LIMITS.personPerHour ||
      (await sent(24, "person")) >= LIMITS.personPerDay ||
      (await sent(24, "everyone")) >= LIMITS.everyonePerDay
    )
      return null;
    const [row] = await tx.insert(t).values({ template, phone, userId }).returning({ id: t.id });
    return row!.id;
  });
}

/**
 * Sends one of the portal's SMS with its current wording, once: a failed one is never repeated.
 * `userId` is whose account it is about, or null for someone without one.
 */
export async function sendSms(
  key: SmsKey,
  to: { phone: string; userId: string | null },
  words: Record<string, string>,
): Promise<SmsSent> {
  const provider = await activeProvider();
  if (!provider) return { ok: false, problem: "no-provider" };
  const message = renderSms(await wording(key), words);
  const id = await reserve(key, to.phone, to.userId);
  if (id === null) {
    console.error(`SMS ${key} not sent: too many already`);
    return { ok: false, problem: "too-many" };
  }
  const result = await sendSmsThrough(provider, to.phone, message);
  await getDb()
    .update(smsSends)
    .set({ outcome: result.ok ? "sent" : result.problem })
    .where(eq(smsSends.id, id))
    .catch((error: unknown) => console.error("SMS outcome could not be saved", error));
  return result.ok ? { ok: true } : { ok: false, problem: result.problem };
}

/** How many SMS went out in the last 30 days, without tests. */
export async function smsSentLately(actor: CurrentUser): Promise<number> {
  requireSuperAdmin(actor);
  const [row] = await getDb()
    .select({ n: count() })
    .from(smsSends)
    .where(
      and(
        // After no clear answer it may have gone out, and been charged.
        or(eq(smsSends.outcome, "sent"), eq(smsSends.outcome, "unclear")),
        gt(smsSends.createdAt, new Date(Date.now() - 30 * 24 * HOUR)),
      ),
    );
  return row?.n ?? 0;
}
