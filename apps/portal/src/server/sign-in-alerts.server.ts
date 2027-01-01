/*
 * Tells someone by email when their account signs in from a browser it hasn't used before. Each
 * browser gets a long-lived random cookie; a hash of it is kept per person in `known_devices`.
 */
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { BlockList } from "node:net";

import { getDb } from "@juviki/core/db.server";
import { deviceName } from "@juviki/core/device-name";
import { signInDetails } from "@juviki/core/email-templates";
import { knownDevices } from "@juviki/core/schema";
import { eq } from "drizzle-orm";
import { Reader } from "mmdb-lib";

import { formatDateTime } from "@/lib/format";
import { portalUrl, sendEmailLater } from "./email.server";

export const DEVICE_COOKIE = "juviki_device";

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/** Long enough to fill in the form after accepting an invitation. */
const NEW_ACCOUNT_MS = 10 * 60 * 1000;

/** Remembers this browser for this person, and emails them if it is new. */
export async function noteSignIn(input: {
  user: { id: string; name: string; email: string; createdAt: Date };
  deviceToken: string;
  ip: string | null;
  headers: Headers;
}) {
  const { user } = input;
  const db = getDb();
  const [other] = await db
    .select({ id: knownDevices.id })
    .from(knownDevices)
    .where(eq(knownDevices.userId, user.id))
    .limit(1);
  const [row] = await db
    .insert(knownDevices)
    .values({ userId: user.id, tokenHash: hash(input.deviceToken) })
    .onConflictDoUpdate({
      target: [knownDevices.userId, knownDevices.tokenHash],
      set: { lastUsedAt: new Date() },
    })
    .returning({ createdAt: knownDevices.createdAt, lastUsedAt: knownDevices.lastUsedAt });
  const isNew = row?.createdAt.getTime() === row?.lastUsedAt.getTime();
  // Nobody needs telling that they signed in to the account they made a moment ago.
  const justJoined = !other && Date.now() - user.createdAt.getTime() < NEW_ACCOUNT_MS;
  if (!isNew || justJoined) return;

  const city = await approximateCity(visitorAddress(input.ip, input.headers));
  sendEmailLater("sign_in_alert", user.email, {
    words: { name: user.name },
    link: `${portalUrl()}/forgot-password`,
    details: signInDetails({
      ...deviceName(input.headers.get("user-agent") ?? ""),
      time: formatDateTime(new Date().toISOString()),
      city,
    }),
    ...(city ? { credit: { text: "IP Geolocation by DB-IP", url: "https://db-ip.com" } } : {}),
  });
}

// https://www.cloudflare.com/ips-v4
const cloudflare = new BlockList();
for (const range of [
  "173.245.48.0/20",
  "103.21.244.0/22",
  "103.22.200.0/22",
  "103.31.4.0/22",
  "141.101.64.0/18",
  "108.162.192.0/18",
  "190.93.240.0/20",
  "188.114.96.0/20",
  "197.234.240.0/22",
  "198.41.128.0/17",
  "162.158.0.0/15",
  "104.16.0.0/13",
  "104.24.0.0/14",
  "172.64.0.0/13",
  "131.0.72.0/22",
]) {
  const [net, bits] = range.split("/");
  cloudflare.addSubnet(net!, Number(bits));
}

/** When the site is behind Cloudflare, the visitor's own address is in a header it adds. */
function visitorAddress(ip: string | null, headers: Headers): string | null {
  if (!ip || ip.includes(":") || !cloudflare.check(ip)) return ip;
  return headers.get("cf-connecting-ip");
}

/** One row of the DB-IP city file. */
interface Place {
  city?: string;
  state1?: string;
  country_code?: string;
}

/**
 * The city an internet address is probably in, from a database file on this server (GEO_CITY_DB),
 * so no address is sent to an outside service. Null when unknown. The file is large and new
 * devices are rare, so it is read when needed rather than kept in memory.
 */
async function approximateCity(ip: string | null): Promise<string | null> {
  const file = process.env["GEO_CITY_DB"];
  if (!file || !ip || ip.includes(":")) return null;
  try {
    const db = new Reader(await readFile(file)) as unknown as { get(ip: string): Place | null };
    const found = db.get(ip);
    if (!found) return null;
    const country =
      found.country_code && new Intl.DisplayNames("en", { type: "region" }).of(found.country_code);
    // "Dar es Salaam (Mbezi Beach B)" claims more than an internet address can tell.
    const city = found.city?.replace(/\s*\(.*$/, "");
    const region = found.state1?.replace(/ Region$/, "");
    return [...new Set([city, region, country])].filter(Boolean).join(", ") || null;
  } catch (error) {
    console.error("City could not be looked up", error);
    return null;
  }
}
