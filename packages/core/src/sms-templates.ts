/*
 * The SMS the portal sends: built-in wording, and how wording becomes an SMS. English only, and
 * never longer than one SMS, because each one is paid for. Super admins change the wording in the
 * portal; changed wording is stored in `sms_templates`. Safe to import in the browser.
 */
import type { Text } from "./site-content/fields";

/** Stored in the database: never rename one. */
export const SMS_KEYS = [
  "sign_in_code",
  "password_changed",
  "staff_invitation",
  "phone_code",
] as const;
export type SmsKey = (typeof SMS_KEYS)[number];

interface SmsTemplate {
  name: Text;
  /** When it is sent. */
  when: Text;
  /** Words in braces, with an example as long as they ever get. All `needed` ones must be used. */
  words: Record<string, { label: Text; sample: string; needed: boolean }>;
  content: string;
}

const CODE = { label: { en: "The code", sw: "Namba" }, sample: "482913", needed: true };
const MINUTES = {
  label: { en: "Minutes it works for", sw: "Dakika za kutumika" },
  sample: "10",
  needed: false,
};

export const SMS_TEMPLATES: Record<SmsKey, SmsTemplate> = {
  sign_in_code: {
    name: { en: "Sign-in code", sw: "Namba ya kuingia" },
    when: {
      en: "When someone with two-step sign-in asks for their code by SMS instead of email.",
      sw: "Mtu mwenye kuingia kwa hatua mbili anapoomba namba kwa SMS badala ya barua pepe.",
    },
    words: { code: CODE, minutes: MINUTES },
    content:
      "JUVIKI Schools: your sign-in code is {code}. It expires in {minutes} minutes. Do not share it with anyone.",
  },
  password_changed: {
    name: { en: "Password changed", sw: "Nenosiri limebadilishwa" },
    when: {
      en: "After a password is changed or reset, to people who confirmed a phone number. They get the email too.",
      sw: "Baada ya nenosiri kubadilishwa, kwa waliothibitisha namba ya simu. Hupata na barua pepe pia.",
    },
    words: {},
    content:
      "JUVIKI Schools: your portal password was changed. If this wasn't you, contact your administrator now.",
  },
  staff_invitation: {
    name: { en: "Staff invitation", sw: "Mwaliko wa mfanyakazi" },
    when: {
      en: "When someone is invited with a phone number in Users and roles. They get the email too.",
      sw: "Mtu anapoalikwa kwa namba ya simu kwenye Watumiaji na majukumu. Hupata na barua pepe pia.",
    },
    words: {
      // 128 random bits; see invite() in the portal.
      link: {
        label: { en: "The link", sw: "Kiungo" },
        sample: "https://portal.juvikischools.ac.tz/invite/Xk3vQ9aLr2TnW8eYb5MsZg",
        needed: true,
      },
      days: {
        label: { en: "Days the link works", sw: "Siku za kiungo" },
        sample: "7",
        needed: false,
      },
    },
    content:
      "JUVIKI Schools: you are invited to the staff portal. Open this link within {days} days: {link}",
  },
  phone_code: {
    name: { en: "Confirm a phone number", sw: "Kuthibitisha namba ya simu" },
    when: {
      en: "When someone adds their phone number under Settings › Account.",
      sw: "Mtu anapoongeza namba yake ya simu kwenye Mipangilio › Akaunti.",
    },
    words: { code: CODE, minutes: MINUTES },
    content:
      "JUVIKI Schools: your code to confirm this phone number is {code}. It expires in {minutes} minutes. Do not share it with anyone.",
  },
};

export const SMS_MAX = 160;

// Any other character turns the whole SMS into a kind that holds only 70.
const PLAIN = new Set(
  "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà",
);
/** Plain too, but each takes the room of two. */
const DOUBLE = new Set("^{}\\[~]|€");

/** How much of an SMS a text takes, and the characters that don't fit in a plain one. */
export function measureSms(text: string): { length: number; odd: string[] } {
  const chars = [...text];
  return {
    length: chars.reduce((n, c) => n + (DOUBLE.has(c) ? 2 : 1), 0),
    odd: [...new Set(chars.filter((c) => !PLAIN.has(c) && !DOUBLE.has(c)))],
  };
}

/** Phones and word processors type curly quotes and long dashes; an SMS needs the plain ones. */
export const tidySms = (typed: string) =>
  typed
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/…/g, "...")
    .replace(/\s+/g, " ")
    .trim();

/** Fills in {words}. */
export function renderSms(content: string, words: Record<string, string>): string {
  return content.replace(/\{([^{}]*)\}/g, (_, w: string) =>
    Object.hasOwn(words, w) ? words[w]! : "",
  );
}

/** The SMS with example details, as long as it can get. */
export function sampleSms(key: SmsKey, content: string): string {
  const { words } = SMS_TEMPLATES[key];
  return renderSms(
    content,
    Object.fromEntries(Object.entries(words).map(([w, { sample }]) => [w, sample])),
  );
}

export type SmsWordingProblem =
  | { code: "empty" }
  | { code: "unknown" | "missing" | "odd"; what: string[] }
  | { code: "long"; length: number };

/** Why this (tidied) wording can't be used, or null when it can. */
export function smsWordingProblem(key: SmsKey, content: string): SmsWordingProblem | null {
  if (!content) return { code: "empty" };
  const { words } = SMS_TEMPLATES[key];
  const used = [...content.matchAll(/\{([^{}]*)\}/g)].map((m) => m[1]!);
  const unknown = [...new Set(used)].filter((w) => !Object.hasOwn(words, w));
  if (unknown.length) return { code: "unknown", what: unknown };
  const missing = Object.keys(words).filter((w) => words[w]!.needed && !used.includes(w));
  if (missing.length) return { code: "missing", what: missing };
  const { length, odd } = measureSms(sampleSms(key, content));
  if (odd.length) return { code: "odd", what: odd };
  return length > SMS_MAX ? { code: "long", length } : null;
}
