/**
 * Sends the portal's emails through the active provider in `email_providers`, which super admins
 * manage in the portal (Providers › Email). Without an active one nothing is sent, and the portal
 * shows invitation links so an admin can pass them on by hand.
 */
import { eq } from "drizzle-orm";
import nodemailer from "nodemailer";

import { getDb } from "./db/client.server";
import { emailProviders, emailTemplates, type EmailProvider } from "./db/schema";
import {
  EMAIL_TEMPLATES,
  renderEmail,
  type EmailContent,
  type EmailKey,
  type EmailValues,
} from "./email-templates";
import { decryptSecret } from "./secrets.server";

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/** Why an email was not sent, in terms the portal can explain. */
export type MailProblem =
  "no-provider" | "password-unreadable" | "sign-in" | "connection" | "encryption" | "refused";

export type MailResult = { ok: true } | { ok: false; problem: MailProblem; detail: string };

/** The portal's own address, for links in emails. */
export const portalUrl = () =>
  (process.env["PORTAL_URL"] ?? "https://portal.juvikischools.ac.tz").replace(/\/$/, "");

async function activeProvider(): Promise<EmailProvider | undefined> {
  const [provider] = await getDb()
    .select()
    .from(emailProviders)
    .where(eq(emailProviders.isActive, true))
    .limit(1);
  return provider;
}

export async function mailConfigured(): Promise<boolean> {
  return (await activeProvider()) !== undefined;
}

function explain(error: unknown): { problem: MailProblem; detail: string } {
  const e = error as { code?: string; message?: string };
  const detail = (e.message ?? String(error)).slice(0, 300);
  if (e.code === "EAUTH") return { problem: "sign-in", detail };
  if (e.code === "ETLS" || /certificate|self-signed|ssl|tls/i.test(detail))
    return { problem: "encryption", detail };
  if (["ECONNECTION", "ETIMEDOUT", "EDNS", "ESOCKET"].includes(e.code ?? ""))
    return { problem: "connection", detail };
  return { problem: "refused", detail };
}

/** Sends one email through a given provider and remembers on the provider how it went. */
export async function sendThrough(
  provider: EmailProvider,
  message: MailMessage,
): Promise<MailResult> {
  const pass = decryptSecret(provider.passwordEncrypted, provider.id);
  let result: MailResult;
  if (pass === null) {
    result = { ok: false, problem: "password-unreadable", detail: "" };
  } else {
    try {
      await nodemailer
        .createTransport({
          host: provider.host,
          port: provider.port,
          secure: provider.security === "tls",
          // Never fall back to an unencrypted connection: the password would be readable.
          requireTLS: provider.security === "starttls",
          auth: { user: provider.username, pass },
          connectionTimeout: 10_000,
          greetingTimeout: 10_000,
          socketTimeout: 20_000,
        })
        .sendMail({
          ...message,
          from: { name: provider.fromName, address: provider.fromAddress },
        });
      result = { ok: true };
    } catch (error) {
      result = { ok: false, ...explain(error) };
    }
  }
  if (!result.ok)
    console.error(`Email via ${provider.name} failed:`, result.problem, result.detail);
  await getDb()
    .update(emailProviders)
    .set(
      result.ok
        ? { lastSentAt: new Date(), updatedAt: provider.updatedAt }
        : {
            lastFailedAt: new Date(),
            lastError: result.detail || result.problem,
            updatedAt: provider.updatedAt,
          },
    )
    .where(eq(emailProviders.id, provider.id))
    .catch((error: unknown) => console.error("Email status could not be saved", error));
  return result;
}

/** Sends one email through the active provider. */
export async function sendMail(message: MailMessage): Promise<MailResult> {
  const provider = await activeProvider();
  if (!provider) return { ok: false, problem: "no-provider", detail: "" };
  return sendThrough(provider, message);
}

/** Changed wording of one email, or null for the built-in wording. */
export async function savedContent(key: EmailKey): Promise<EmailContent | null> {
  const [row] = await getDb()
    .select({ content: emailTemplates.content })
    .from(emailTemplates)
    .where(eq(emailTemplates.key, key))
    .limit(1);
  return row?.content ?? null;
}

/** Sends one of the portal's emails with its current wording. */
export async function sendEmail(
  key: EmailKey,
  to: string,
  values: EmailValues,
): Promise<MailResult> {
  const content = (await savedContent(key)) ?? EMAIL_TEMPLATES[key].content;
  return sendMail({ to, ...renderEmail(key, content, values) });
}
