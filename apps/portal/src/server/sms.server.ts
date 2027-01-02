/*
 * SMS providers, for super admins. Keys are encrypted before saving and never leave the server.
 */
import { randomUUID } from "node:crypto";

import { listChanges, type Change } from "@juviki/core/activity";
import { getDb } from "@juviki/core/db.server";
import { smsProviders, type SmsProvider } from "@juviki/core/schema";
import { encryptSecret } from "@juviki/core/secrets.server";
import type { SmsService } from "@juviki/core/sms";
import {
  sendSmsThrough,
  smsAccount,
  smsDelivery,
  type SmsAccount,
  type SmsDelivery,
  type SmsResult,
} from "@juviki/core/sms.server";
import { asc, count, eq } from "drizzle-orm";

import { logActivity } from "./activity.server";
import { ProviderError, requireSuperAdmin } from "./email.server";
import type { CurrentUser } from "./session.server";

export interface SmsProviderInput {
  name: string;
  service: SmsService;
  senderId: string;
  /** Empty keeps the saved key. */
  apiKey: string;
}

const plain = (s: string) => ({ en: s, sw: s });
const KEY_CHANGED: Change = { path: ["apiKey"], before: null, after: "changed" };

export async function listSmsProviders(actor: CurrentUser) {
  requireSuperAdmin(actor);
  const rows = await getDb().select().from(smsProviders).orderBy(asc(smsProviders.createdAt));
  return rows.map((p) => ({
    id: p.id,
    name: p.name,
    service: p.service,
    sender_id: p.senderId,
    is_active: p.isActive,
    last_sent_at: p.lastSentAt?.toISOString() ?? null,
    last_failed_at: p.lastFailedAt?.toISOString() ?? null,
    last_error: p.lastError,
  }));
}

/** Adds a provider, or changes the one with `id`. The very first one is used straight away. */
export async function saveSmsProvider(
  actor: CurrentUser,
  id: string | null,
  input: SmsProviderInput,
) {
  requireSuperAdmin(actor);
  const { apiKey, ...settings } = input;
  await getDb().transaction(async (tx) => {
    if (id === null) {
      if (!apiKey) throw new ProviderError("password-needed");
      const [row] = await tx.select({ n: count() }).from(smsProviders);
      const newId = randomUUID();
      await tx.insert(smsProviders).values({
        ...settings,
        id: newId,
        apiKeyEncrypted: encryptSecret(apiKey, newId),
        isActive: row?.n === 0,
      });
      await logActivity(tx, actor, {
        school: null,
        action: "sms_provider_added",
        kind: "sms_provider",
        key: newId,
        label: plain(settings.name),
        changes: listChanges({}, { ...settings }),
      });
      return;
    }
    const [old] = await tx.select().from(smsProviders).where(eq(smsProviders.id, id)).limit(1);
    if (!old) throw new ProviderError("not-found");
    // A saved key only ever goes to the company it was typed for.
    if (!apiKey && old.service !== settings.service) throw new ProviderError("password-needed");
    await tx
      .update(smsProviders)
      .set({
        ...settings,
        ...(apiKey ? { apiKeyEncrypted: encryptSecret(apiKey, id) } : {}),
        // What went wrong before says nothing about the new settings.
        lastSentAt: null,
        lastFailedAt: null,
        lastError: null,
      })
      .where(eq(smsProviders.id, id));
    const before = { name: old.name, service: old.service, senderId: old.senderId };
    await logActivity(tx, actor, {
      school: null,
      action: "sms_provider_changed",
      kind: "sms_provider",
      key: id,
      label: plain(settings.name),
      changes: [...listChanges(before, { ...settings }), ...(apiKey ? [KEY_CHANGED] : [])],
    });
  });
}

/** Sends every SMS through this provider from now on. */
export async function activateSmsProvider(actor: CurrentUser, id: string) {
  requireSuperAdmin(actor);
  await getDb().transaction(async (tx) => {
    const [next] = await tx.select().from(smsProviders).where(eq(smsProviders.id, id)).limit(1);
    if (!next) throw new ProviderError("not-found");
    if (next.isActive) return;
    const previous = await tx
      .update(smsProviders)
      .set({ isActive: false })
      .where(eq(smsProviders.isActive, true))
      .returning({ name: smsProviders.name });
    await tx.update(smsProviders).set({ isActive: true }).where(eq(smsProviders.id, id));
    await logActivity(tx, actor, {
      school: null,
      action: "sms_provider_activated",
      kind: "sms_provider",
      key: id,
      label: plain(next.name),
      changes: [{ path: ["active"], before: previous[0]?.name ?? null, after: next.name }],
    });
  });
}

/** Removes a provider. The one in use can only go when it is the last. */
export async function removeSmsProvider(actor: CurrentUser, id: string) {
  requireSuperAdmin(actor);
  await getDb().transaction(async (tx) => {
    const rows = await tx.select().from(smsProviders);
    const old = rows.find((p) => p.id === id);
    if (!old) return;
    if (old.isActive && rows.length > 1) throw new ProviderError("active");
    await tx.delete(smsProviders).where(eq(smsProviders.id, id));
    await logActivity(tx, actor, {
      school: null,
      action: "sms_provider_removed",
      kind: "sms_provider",
      key: id,
      label: plain(old.name),
    });
  });
}

async function findProvider(actor: CurrentUser, id: string): Promise<SmsProvider> {
  requireSuperAdmin(actor);
  const [provider] = await getDb()
    .select()
    .from(smsProviders)
    .where(eq(smsProviders.id, id))
    .limit(1);
  if (!provider) throw new ProviderError("not-found");
  return provider;
}

/** Kept under 160 plain characters, so that a test is charged as one SMS. */
const TEST_MESSAGE =
  "JUVIKI Schools: this is a test SMS from the portal. Hii ni SMS ya jaribio kutoka portal.";

/** Sends one test SMS through one provider, in use or not. It costs the price of one SMS. */
export async function testSmsProvider(
  actor: CurrentUser,
  id: string,
  to: string,
): Promise<SmsResult> {
  return sendSmsThrough(await findProvider(actor, id), to, TEST_MESSAGE);
}

/** Balance and sender ID approval. Sends nothing, so it costs nothing. */
export async function checkSmsAccount(actor: CurrentUser, id: string): Promise<SmsAccount> {
  return smsAccount(await findProvider(actor, id));
}

export async function checkSmsDelivery(
  actor: CurrentUser,
  id: string,
  batchId: string,
): Promise<SmsDelivery> {
  return smsDelivery(await findProvider(actor, id), batchId);
}
