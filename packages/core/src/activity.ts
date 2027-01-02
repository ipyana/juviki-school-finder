/*
 * Drafts and the activity log: the kinds of things staff change, and how a change is described.
 * Safe to import in the browser.
 */
import type { JsonValue } from "./site-content/fields";

/** Website content that can have a draft. Stored in the database: never rename one. */
export const DRAFT_KINDS = [
  "section",
  "admissions",
  "news",
  "fee",
  "photo",
  "staff",
  "page",
] as const;
export type DraftKind = (typeof DRAFT_KINDS)[number];

export const ACTIVITY_KINDS = [
  ...DRAFT_KINDS,
  "library_photo",
  "school",
  "user",
  "email_provider",
  "email_template",
  "sms_provider",
  "sms_template",
] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

/** Stored in the database: never rename one. */
export type ActivityAction =
  | "created"
  | "updated"
  | "deleted"
  | "draft_saved"
  | "draft_discarded"
  | "shown"
  | "hidden"
  | "reset"
  | "photo_added"
  | "photo_renamed"
  | "photo_removed"
  | "school_added"
  | "school_changed"
  | "school_published"
  | "school_hidden"
  | "school_deleted"
  | "invited"
  | "invite_cancelled"
  | "invite_accepted"
  | "role_added"
  | "role_removed"
  | "provider_added"
  | "provider_changed"
  | "provider_activated"
  | "provider_removed"
  | "sms_provider_added"
  | "sms_provider_changed"
  | "sms_provider_activated"
  | "sms_provider_removed"
  | "template_changed"
  | "template_reset"
  | "sms_template_changed"
  | "sms_template_reset"
  | "phone_confirmed"
  | "phone_removed"
  | "two_step_on"
  | "two_step_off"
  | "backup_codes_renewed"
  | "backup_code_used";

/** One changed value. `path` leads to it: field keys, and positions (from 0) inside lists. */
export interface Change {
  path: (string | number)[];
  /** Null when the value was empty or not there. */
  before: string | null;
  after: string | null;
}

const MAX_CHANGES = 60;
const MAX_LENGTH = 500;

const isObject = (v: unknown): v is { [key: string]: JsonValue } =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const same = (a: JsonValue | undefined, b: JsonValue | undefined): boolean =>
  compare(a, b).length === 0;

/** A value as short text; a whole list item becomes its texts joined together. */
function describe(value: JsonValue | undefined): string | null {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "object") return String(value);
  const parts = Object.values(value).map(describe).filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
}

function compare(
  before: JsonValue | undefined,
  after: JsonValue | undefined,
  path: (string | number)[] = [],
): Change[] {
  if (Array.isArray(before) && Array.isArray(after)) {
    // Skip what is equal at both ends, so adding or removing one item reads as just that.
    let start = 0;
    while (start < before.length && start < after.length && same(before[start], after[start]))
      start++;
    let b = before.length;
    let a = after.length;
    while (b > start && a > start && same(before[b - 1], after[a - 1])) {
      b--;
      a--;
    }
    const out: Change[] = [];
    for (let i = start; i < Math.max(a, b); i++) {
      out.push(
        ...compare(i < b ? before[i] : undefined, i < a ? after[i] : undefined, [...path, i]),
      );
    }
    return out;
  }
  if (isObject(before) && isObject(after)) {
    const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])];
    return keys.flatMap((k) => compare(before[k], after[k], [...path, k]));
  }
  const [x, y] = [describe(before), describe(after)];
  return x === y ? [] : [{ path, before: x, after: y }];
}

const shorten = (v: string | null) =>
  v !== null && v.length > MAX_LENGTH ? `${v.slice(0, MAX_LENGTH)}…` : v;

/** What differs between two versions of an item, kept short enough to store in the log. */
export function listChanges(before: JsonValue, after: JsonValue): Change[] {
  return compare(before, after)
    .slice(0, MAX_CHANGES)
    .map((c) => ({ ...c, before: shorten(c.before), after: shorten(c.after) }));
}
