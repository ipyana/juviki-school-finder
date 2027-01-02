/**
 * Talks to the SMS companies in `sms_providers`, which super admins manage in the portal
 * (Providers › SMS). Every SMS costs money, so a failed one is never sent again automatically.
 */
import { eq } from "drizzle-orm";

import { getDb } from "./db/client.server";
import { smsProviders, type SmsProvider } from "./db/schema";
import { decryptSecret } from "./secrets.server";
import type { SmsService } from "./sms";

/** Why an SMS or a question to the company failed, in terms the portal can explain. */
export type SmsProblem =
  | "key-unreadable"
  | "key-refused"
  | "balance"
  | "connection"
  /** No clear answer after the SMS was handed over: it may have gone out. */
  | "unclear"
  | "refused";

type Failure = { ok: false; problem: SmsProblem; detail: string };

/** `batchId` is the company's own reference, for asking later whether the SMS arrived. */
export type SmsResult = { ok: true; batchId: string } | Failure;

export type SmsAccount =
  | {
      ok: true;
      /** As the company reports it; null when it doesn't say. */
      balance: number | null;
      /** What the company says about our sender ID, e.g. "approved"; null when it isn't listed. */
      senderStatus: string | null;
    }
  | Failure;

export type SmsDelivery = { ok: true; delivered: number; failed: number } | Failure;

/** One SMS company's API. */
interface Gateway {
  send(key: string, senderId: string, to: string, message: string): Promise<SmsResult>;
  account(key: string, senderId: string): Promise<SmsAccount>;
  delivery(key: string, batchId: string): Promise<SmsDelivery>;
}

/* ---------- Meseji: https://meseji.co.tz/docs (opens from the link on their home page) ---------- */

const MESEJI = "https://meseji.co.tz/api/v1";

type Json = Record<string, unknown>;
const isJson = (v: unknown): v is Json => typeof v === "object" && v !== null;
const isNumber = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const sameSender = (a: unknown, b: string) =>
  typeof a === "string" && a.toLowerCase() === b.toLowerCase();

/** Meseji documents no error codes, so this goes by the HTTP status and the words it sends. */
function mesejiProblem(status: number, detail: string): SmsProblem {
  if (status === 401) return "key-refused";
  if (status === 402 || /balance|credit|salio/i.test(detail)) return "balance";
  if (status === 403) return "key-refused";
  return "refused";
}

async function meseji(
  key: string,
  path: string,
  body?: Json,
): Promise<{ ok: true; data: unknown } | Failure> {
  // A lost answer matters only when sending; asking again costs nothing.
  const lost = body ? "unclear" : "connection";
  const fail = (problem: SmsProblem, detail: string): Failure => ({
    ok: false,
    problem,
    detail: detail.replaceAll(key, "•••").slice(0, 300),
  });
  try {
    const res = await fetch(MESEJI + path, {
      method: body ? "POST" : "GET",
      headers: { "x-api-key": key, "content-type": "application/json" },
      ...(body ? { body: JSON.stringify(body) } : {}),
      // Following a redirect would hand the key to another address.
      redirect: "error",
      signal: AbortSignal.timeout(20_000),
    });
    const text = await res.text();
    let data: unknown = null;
    try {
      data = JSON.parse(text);
    } catch {
      // Not JSON, e.g. an error page from their web server; handled below.
    }
    const said = isJson(data) ? (data["error"] ?? data["message"]) : undefined;
    const detail = typeof said === "string" ? said : `HTTP ${res.status}`;
    if (res.status >= 500) return fail(lost, detail);
    if (!res.ok) return fail(mesejiProblem(res.status, detail), detail);
    if (!isJson(data)) return fail(lost, detail);
    if (data["error"] || data["status"] === "error" || data["status"] === "failed")
      return fail(mesejiProblem(res.status, detail), detail);
    return { ok: true, data };
  } catch (error) {
    const e = error as { message?: string; cause?: { code?: string; message?: string } };
    const code = e.cause?.code ?? "";
    // These fail before anything is handed over, so the SMS certainly wasn't sent.
    const neverSent = /^(ENOTFOUND|EAI_AGAIN|ECONNREFUSED|UND_ERR_CONNECT_TIMEOUT|.*CERT.*)$/;
    const detail = e.cause?.message ?? e.message ?? String(error);
    return fail(neverSent.test(code) ? "connection" : lost, detail);
  }
}

const GATEWAYS: Record<SmsService, Gateway> = {
  meseji: {
    async send(key, senderId, to, message) {
      const r = await meseji(key, "/sms/send", { sender_id: senderId, message, contacts: to });
      if (!r.ok) return r;
      const batchId = (r.data as Json)["batch_id"];
      return typeof batchId === "string" || typeof batchId === "number"
        ? { ok: true, batchId: String(batchId) }
        : { ok: false, problem: "unclear", detail: "No batch_id in the answer" };
    },
    async account(key, senderId) {
      const [stats, senders] = await Promise.all([
        meseji(key, "/sms/user-stats"),
        meseji(key, "/sms/sender-ids"),
      ]);
      if (!stats.ok) return stats;
      if (!senders.ok) return senders;
      const balance = (stats.data as Json)["balance"];
      const list: unknown[] = Array.isArray(senders.data) ? senders.data : [];
      const mine = list.filter(isJson).filter((s) => sameSender(s["sender_id"], senderId));
      // The same name can be listed more than once, e.g. refused and asked for again.
      const best = mine.find((s) => s["status"] === "approved") ?? mine[0];
      return {
        ok: true,
        balance: isNumber(balance) ? balance : null,
        senderStatus: best ? String(best["status"]) : null,
      };
    },
    async delivery(key, batchId) {
      const r = await meseji(key, `/sms/stats/${encodeURIComponent(batchId)}`);
      if (!r.ok) return r;
      const { successful, failed } = r.data as Json;
      return isNumber(successful) && isNumber(failed)
        ? { ok: true, delivered: successful, failed }
        : { ok: false, problem: "refused", detail: "No delivery figures in the answer" };
    },
  },
};

/* ---------- Any company ---------- */

const KEY_UNREADABLE: Failure = { ok: false, problem: "key-unreadable", detail: "" };

/** Sends one SMS through a given provider and remembers on the provider how it went. */
export async function sendSmsThrough(
  provider: SmsProvider,
  to: string,
  message: string,
): Promise<SmsResult> {
  const key = decryptSecret(provider.apiKeyEncrypted, provider.id);
  const result =
    key === null
      ? KEY_UNREADABLE
      : await GATEWAYS[provider.service].send(key, provider.senderId, to, message);
  if (!result.ok) console.error(`SMS via ${provider.name} failed:`, result.problem, result.detail);
  await getDb()
    .update(smsProviders)
    .set(
      result.ok
        ? { lastSentAt: new Date(), updatedAt: provider.updatedAt }
        : {
            lastFailedAt: new Date(),
            lastError: result.detail || result.problem,
            updatedAt: provider.updatedAt,
          },
    )
    .where(eq(smsProviders.id, provider.id))
    .catch((error: unknown) => console.error("SMS status could not be saved", error));
  return result;
}

/** Asks the company for the balance and whether the sender ID is approved. Sends nothing. */
export async function smsAccount(provider: SmsProvider): Promise<SmsAccount> {
  const key = decryptSecret(provider.apiKeyEncrypted, provider.id);
  return key === null ? KEY_UNREADABLE : GATEWAYS[provider.service].account(key, provider.senderId);
}

/** Asks the company whether an SMS sent earlier arrived. */
export async function smsDelivery(provider: SmsProvider, batchId: string): Promise<SmsDelivery> {
  const key = decryptSecret(provider.apiKeyEncrypted, provider.id);
  return key === null ? KEY_UNREADABLE : GATEWAYS[provider.service].delivery(key, batchId);
}
