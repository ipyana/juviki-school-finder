/*
 * A small description language for editable content. Each website section lists the fields it
 * owns; the portal draws a form from the list and the server builds a validator from it, so a
 * new editable section needs no new form or validation code.
 */
import { z } from "zod";

import { SCHOOL_SLUG_MAX, SLUG_PATTERN } from "../schools";
import { isSiteLink, type SiteScope } from "./links";

export type Text = { en: string; sw: string };

export type JsonValue =
  string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

export const ICON_KEYS = [
  "book",
  "heart",
  "shield",
  "sprout",
  "users",
  "music",
  "trophy",
  "bus",
  "utensils",
  "palette",
  "flask",
  "globe",
] as const;
export type IconKey = (typeof ICON_KEYS)[number];

interface Base {
  key: string;
  label: Text;
  help?: Text;
}

export type Field =
  /**
   * Text in English and Swahili, one line or several. `optional: "sw"` needs only the English;
   * whoever shows it must fall back to that.
   */
  | (Base & { kind: "text" | "longtext"; optional?: boolean | "sw"; max?: number })
  /** One value for both languages: a name, phone number or link. */
  | (Base & {
      kind: "plain";
      optional?: boolean;
      max?: number;
      format?: "url" | "email" | "phone" | "slug";
      /** An email or phone number may be left empty unless this is set. */
      required?: boolean;
    })
  /** Where a menu entry or button goes; see links.ts. */
  | (Base & { kind: "link"; scope: SiteScope; optional?: boolean })
  | (Base & { kind: "number"; min?: number; max?: number })
  | (Base & { kind: "date" })
  /** Several paragraphs in both languages, edited as one text with blank lines between. */
  | (Base & { kind: "paragraphs" })
  /** One of a fixed set of values. */
  | (Base & { kind: "choice"; options: { value: string; label: Text }[] })
  /** One of the schools, by its slug. It may be hidden or gone: whoever shows it must cope. */
  | (Base & { kind: "school" })
  | (Base & { kind: "icon" })
  /** A picture address: an uploaded file ("/media/...") or a built-in picture ("builtin:..."). */
  | (Base & { kind: "image"; optional?: boolean })
  /** A picture with a caption for screen readers; stand-in drawings become photos once uploaded. */
  | (Base & { kind: "photo" })
  | (Base & { kind: "group"; fields: Field[] })
  | (Base & {
      kind: "list";
      item: Field[];
      /** Which item field names the item in the list (e.g. "title"). */
      itemTitle: string;
      min?: number;
      max?: number;
    });

const text = (max: number, optional?: boolean) => {
  const s = z.string().trim().max(max);
  return optional ? s : s.min(1);
};

const imageRef = z
  .string()
  .max(300)
  .regex(/^(builtin:[a-z]+|\/media\/[A-Za-z0-9/_.%-]+)$/, "Not a picture address");

const photoSchema = z.union([
  z.object({
    kind: z.literal("photo"),
    src: imageRef,
    alt: z.object({ en: text(200, true), sw: text(200, true) }),
  }),
  z.object({
    kind: z.literal("mock"),
    icon: z.enum(ICON_KEYS),
    tone: z.enum(["primary", "sun"]),
    alt: z.object({ en: text(200, true), sw: text(200, true) }),
  }),
]);

/**
 * True for an ordinary web address (http or https). Anything else, such as "javascript:",
 * "data:" or "vbscript:", could run code when a visitor clicks the link, so it is refused
 * when saved and dropped when shown.
 */
export function isWebUrl(value: string): boolean {
  try {
    const { protocol } = new URL(value);
    return protocol === "https:" || protocol === "http:";
  } catch {
    return false;
  }
}

/** The address if it is a web address, otherwise "" (so no link is shown). */
export function safeWebUrl(value: string | null | undefined): string {
  return value && isWebUrl(value.trim()) ? value.trim() : "";
}

const webUrl = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === "" || isWebUrl(v), "Use a link that starts with https://");

/** The validator for one field's value. */
export function fieldSchema(field: Field): z.ZodType<JsonValue> {
  switch (field.kind) {
    case "text":
    case "longtext": {
      const max = field.max ?? (field.kind === "text" ? 200 : 4000);
      return z.object({
        en: text(max, field.optional === true),
        sw: text(max, Boolean(field.optional)),
      });
    }
    case "plain": {
      const base = text(field.max ?? 300, field.optional);
      if (field.format === "url") return webUrl;
      if (field.format === "email") {
        const email = z.email().max(200);
        return field.required ? email : z.union([z.literal(""), email]);
      }
      if (field.format === "phone")
        return z
          .string()
          .trim()
          .min(field.required ? 7 : 0)
          .max(30)
          .regex(/^\+?[0-9 ]*$/, "Digits only");
      if (field.format === "slug")
        return z
          .string()
          .trim()
          .max(field.max ?? 60)
          .regex(SLUG_PATTERN, "Small letters, numbers and - only");
      return base;
    }
    case "link":
      return z
        .string()
        .trim()
        .max(300)
        .refine(
          (v) => (v === "" ? Boolean(field.optional) : isSiteLink(field.scope, v)),
          "Choose a page or use a link that starts with https://",
        );
    case "number":
      return z
        .number()
        .min(field.min ?? 0)
        .max(field.max ?? 1_000_000);
    case "date":
      return z.iso.date();
    case "paragraphs":
      return z
        .array(z.object({ en: text(4000), sw: text(4000) }))
        .min(1)
        .max(12);
    case "choice":
      return z.enum(field.options.map((o) => o.value) as [string, ...string[]]);
    case "school":
      // Only the form is checked. If a school that is hidden or gone made the content invalid, the
      // whole section would fall back to its built-in text.
      return z.string().max(SCHOOL_SLUG_MAX).regex(SLUG_PATTERN, "Choose a school");
    case "icon":
      return z.enum(ICON_KEYS);
    case "image":
      return field.optional ? z.union([z.literal(""), imageRef]) : imageRef;
    case "photo":
      return photoSchema as z.ZodType<JsonValue>;
    case "group":
      return objectSchema(field.fields);
    case "list":
      return z
        .array(objectSchema(field.item))
        .min(field.min ?? 0)
        .max(field.max ?? 24);
  }
}

/** The validator for an object made of `fields`. Unknown keys are dropped. */
export function objectSchema(fields: Field[]): z.ZodType<{ [key: string]: JsonValue }> {
  return z.object(Object.fromEntries(fields.map((f) => [f.key, fieldSchema(f)]))) as z.ZodType<{
    [key: string]: JsonValue;
  }>;
}

/** An empty value for a new list item or a blank form. */
export function emptyValue(field: Field): JsonValue {
  switch (field.kind) {
    case "text":
    case "longtext":
      return { en: "", sw: "" };
    case "plain":
    case "link":
    case "school":
    case "image":
      return "";
    case "number":
      return 0;
    case "date":
      return new Date().toISOString().slice(0, 10);
    case "paragraphs":
      return [];
    case "choice":
      return field.options[0]?.value ?? "";
    case "icon":
      return "book";
    case "photo":
      return { kind: "mock", icon: "book", tone: "primary", alt: { en: "", sw: "" } };
    case "group":
      return emptyObject(field.fields);
    case "list":
      return [];
  }
}

export function emptyObject(fields: Field[]): { [key: string]: JsonValue } {
  return Object.fromEntries(fields.map((f) => [f.key, emptyValue(f)]));
}

/** Fills in any missing values (e.g. an optional suffix the built-in content leaves out). */
export function fillMissing(
  fields: Field[],
  value: JsonValue | undefined,
): { [key: string]: JsonValue } {
  const obj = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  return Object.fromEntries(
    fields.map((f) => {
      const v = obj[f.key];
      if (v === undefined || v === null) return [f.key, emptyValue(f)];
      if (f.kind === "group") return [f.key, fillMissing(f.fields, v)];
      if (f.kind === "list" && Array.isArray(v))
        return [f.key, v.map((item) => fillMissing(f.item, item))];
      return [f.key, v];
    }),
  );
}
