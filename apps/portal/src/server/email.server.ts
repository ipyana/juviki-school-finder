/*
 * Email providers and wording, for super admins, and the one way the portal sends its emails.
 * Provider passwords are encrypted before saving and never leave the server.
 */
import { randomUUID } from "node:crypto";

import type { Change } from "@juviki/core/activity";
import { getDb } from "@juviki/core/db.server";
import {
  EMAIL_KEYS,
  EMAIL_TEMPLATES,
  renderEmail,
  renderSample,
  type EmailContent,
  type EmailKey,
  type EmailValues,
} from "@juviki/core/email-templates";
import { listChanges } from "@juviki/core/activity";
import { sendMail, sendThrough, type MailResult } from "@juviki/core/mail.server";
import { isSuperAdmin } from "@juviki/core/permissions";
import { emailProviders, emailTemplates } from "@juviki/core/schema";
import { encryptSecret } from "@juviki/core/secrets.server";
import { asc, count, eq } from "drizzle-orm";

import { logActivity } from "./activity.server";
import { AccessDenied, type CurrentUser } from "./session.server";

export interface ProviderInput {
  name: string;
  host: string;
  port: number;
  security: "starttls" | "tls";
  username: string;
  /** Empty keeps the saved password. */
  password: string;
  fromName: string;
  fromAddress: string;
}

export type ProviderProblem = "not-found" | "password-needed" | "active";

export class ProviderError extends Error {
  constructor(public code: ProviderProblem) {
    super(code);
    this.name = "ProviderError";
  }
}

export const portalUrl = () =>
  (process.env["PORTAL_URL"] ?? "https://portal.juvikischools.ac.tz").replace(/\/$/, "");

export function requireSuperAdmin(actor: CurrentUser) {
  if (!isSuperAdmin(actor.memberships)) throw new AccessDenied();
}

const plain = (s: string) => ({ en: s, sw: s });
const PASSWORD_CHANGED: Change = { path: ["password"], before: null, after: "changed" };

/* ---------- Providers ---------- */

export async function listProviders(actor: CurrentUser) {
  requireSuperAdmin(actor);
  const rows = await getDb().select().from(emailProviders).orderBy(asc(emailProviders.createdAt));
  return rows.map((p) => ({
    id: p.id,
    name: p.name,
    host: p.host,
    port: p.port,
    security: p.security,
    username: p.username,
    from_name: p.fromName,
    from_address: p.fromAddress,
    is_active: p.isActive,
    last_sent_at: p.lastSentAt?.toISOString() ?? null,
    last_failed_at: p.lastFailedAt?.toISOString() ?? null,
    last_error: p.lastError,
  }));
}

/** Adds a provider, or changes the one with `id`. The very first one is used straight away. */
export async function saveProvider(actor: CurrentUser, id: string | null, input: ProviderInput) {
  requireSuperAdmin(actor);
  const { password, ...settings } = input;
  await getDb().transaction(async (tx) => {
    if (id === null) {
      if (!password) throw new ProviderError("password-needed");
      const [row] = await tx.select({ n: count() }).from(emailProviders);
      const newId = randomUUID();
      await tx.insert(emailProviders).values({
        ...settings,
        id: newId,
        passwordEncrypted: encryptSecret(password, newId),
        isActive: row?.n === 0,
      });
      await logActivity(tx, actor, {
        school: null,
        action: "provider_added",
        kind: "email_provider",
        key: newId,
        label: plain(settings.name),
        changes: listChanges({}, { ...settings }),
      });
      return;
    }
    const [old] = await tx.select().from(emailProviders).where(eq(emailProviders.id, id)).limit(1);
    if (!old) throw new ProviderError("not-found");
    // A saved password only ever goes to the server and account it was typed for.
    if (!password && (old.host !== settings.host || old.username !== settings.username))
      throw new ProviderError("password-needed");
    await tx
      .update(emailProviders)
      .set({
        ...settings,
        ...(password ? { passwordEncrypted: encryptSecret(password, id) } : {}),
        // What went wrong before says nothing about the new settings.
        lastSentAt: null,
        lastFailedAt: null,
        lastError: null,
      })
      .where(eq(emailProviders.id, id));
    const before = Object.fromEntries(
      Object.keys(settings).map((k) => [k, old[k as keyof typeof settings]]),
    );
    await logActivity(tx, actor, {
      school: null,
      action: "provider_changed",
      kind: "email_provider",
      key: id,
      label: plain(settings.name),
      changes: [...listChanges(before, { ...settings }), ...(password ? [PASSWORD_CHANGED] : [])],
    });
  });
}

/** Sends every email through this provider from now on. */
export async function activateProvider(actor: CurrentUser, id: string) {
  requireSuperAdmin(actor);
  await getDb().transaction(async (tx) => {
    const [next] = await tx.select().from(emailProviders).where(eq(emailProviders.id, id)).limit(1);
    if (!next) throw new ProviderError("not-found");
    if (next.isActive) return;
    const previous = await tx
      .update(emailProviders)
      .set({ isActive: false })
      .where(eq(emailProviders.isActive, true))
      .returning({ name: emailProviders.name });
    await tx.update(emailProviders).set({ isActive: true }).where(eq(emailProviders.id, id));
    await logActivity(tx, actor, {
      school: null,
      action: "provider_activated",
      kind: "email_provider",
      key: id,
      label: plain(next.name),
      changes: [{ path: ["active"], before: previous[0]?.name ?? null, after: next.name }],
    });
  });
}

/** Removes a provider. The one in use can only go when it is the last. */
export async function removeProvider(actor: CurrentUser, id: string) {
  requireSuperAdmin(actor);
  await getDb().transaction(async (tx) => {
    const rows = await tx.select().from(emailProviders);
    const old = rows.find((p) => p.id === id);
    if (!old) return;
    if (old.isActive && rows.length > 1) throw new ProviderError("active");
    await tx.delete(emailProviders).where(eq(emailProviders.id, id));
    await logActivity(tx, actor, {
      school: null,
      action: "provider_removed",
      kind: "email_provider",
      key: id,
      label: plain(old.name),
    });
  });
}

/** Sends a short test email through one provider, in use or not. */
export async function testProvider(
  actor: CurrentUser,
  id: string,
  to: string,
): Promise<MailResult> {
  requireSuperAdmin(actor);
  const [provider] = await getDb()
    .select()
    .from(emailProviders)
    .where(eq(emailProviders.id, id))
    .limit(1);
  if (!provider) throw new ProviderError("not-found");
  const lines = [
    `This test was sent from the JUVIKI Schools portal through ${provider.name}. Email is working.`,
    `Jaribio hili limetumwa kutoka portal ya JUVIKI Schools kupitia ${provider.name}. Barua pepe inafanya kazi.`,
  ];
  const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  return sendThrough(provider, {
    to,
    subject: "JUVIKI Schools: test email / barua pepe ya jaribio",
    text: lines.join("\n\n"),
    html: lines.map((l) => `<p>${escape(l)}</p>`).join(""),
  });
}

/* ---------- Wording ---------- */

async function savedContent(key: EmailKey): Promise<EmailContent | null> {
  const [row] = await getDb()
    .select({ content: emailTemplates.content })
    .from(emailTemplates)
    .where(eq(emailTemplates.key, key))
    .limit(1);
  return row?.content ?? null;
}

export async function listTemplates(actor: CurrentUser) {
  requireSuperAdmin(actor);
  const rows = await getDb().select().from(emailTemplates);
  return {
    portal_url: portalUrl(),
    templates: EMAIL_KEYS.map((key) => {
      const row = rows.find((r) => r.key === key);
      return {
        key,
        content: row?.content ?? EMAIL_TEMPLATES[key].content,
        changed_at: row?.updatedAt.toISOString() ?? null,
      };
    }),
  };
}

/** Saves changed wording; null goes back to the built-in wording. */
export async function saveTemplate(
  actor: CurrentUser,
  key: EmailKey,
  content: EmailContent | null,
) {
  requireSuperAdmin(actor);
  const builtIn = EMAIL_TEMPLATES[key].content;
  const before = (await savedContent(key)) ?? builtIn;
  const changes = listChanges({ ...before }, { ...(content ?? builtIn) });
  if (content !== null && changes.length === 0) return;
  await getDb().transaction(async (tx) => {
    if (content === null) {
      await tx.delete(emailTemplates).where(eq(emailTemplates.key, key));
    } else {
      await tx
        .insert(emailTemplates)
        .values({ key, content })
        .onConflictDoUpdate({
          target: emailTemplates.key,
          set: { content, updatedAt: new Date() },
        });
    }
    await logActivity(tx, actor, {
      school: null,
      action: content === null ? "template_reset" : "template_changed",
      kind: "email_template",
      key,
      label: EMAIL_TEMPLATES[key].name,
      changes,
    });
  });
}

/** Sends the wording in the form, with example values, to the person editing it. */
export async function testTemplate(actor: CurrentUser, key: EmailKey, content: EmailContent) {
  requireSuperAdmin(actor);
  return sendMail({ to: actor.email, ...renderSample(key, content, portalUrl()) });
}

/* ---------- Sending ---------- */

/** Sends one of the portal's emails with its current wording. */
export async function sendEmail(
  key: EmailKey,
  to: string,
  values: EmailValues,
): Promise<MailResult> {
  const content = (await savedContent(key)) ?? EMAIL_TEMPLATES[key].content;
  return sendMail({ to, ...renderEmail(key, content, values) });
}

/**
 * Sends without making the person wait, for emails their request doesn't depend on. Also keeps
 * the time a password reset takes from telling strangers whether an address has an account.
 */
export function sendEmailLater(...args: Parameters<typeof sendEmail>) {
  sendEmail(...args).catch((error: unknown) => console.error("Email could not be sent", error));
}
