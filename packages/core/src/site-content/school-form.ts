/*
 * The form for adding a school and changing its details (table sites). Like the website's sections
 * it is described with fields, so the portal draws it and the server checks it from one list.
 */
import { SCHOOL_COLORS, SCHOOL_SLUG_MAX, type SchoolDetails } from "../schools";
import { objectSchema, type Field, type JsonValue, type Text } from "./fields";

const t = (en: string, sw: string): Text => ({ en, sw });

const NAMES: Field[] = [
  {
    key: "name",
    label: t("Full name", "Jina kamili"),
    help: t(
      "As it should appear on the website, e.g. Riverside Pre and Primary School.",
      "Kama litakavyoonekana kwenye tovuti, mfano Riverside Pre and Primary School.",
    ),
    kind: "plain",
    max: 80,
  },
  {
    key: "shortName",
    label: t("Short name", "Jina fupi"),
    help: t(
      "For buttons and small screens, e.g. Riverside.",
      "Kwa vitufe na simu, mfano Riverside.",
    ),
    kind: "plain",
    max: 30,
  },
];

const SLUG: Field = {
  key: "slug",
  label: t("Web address", "Anwani ya tovuti"),
  help: t(
    "One short word in small letters, e.g. riverside. It can't be changed later.",
    "Neno moja fupi kwa herufi ndogo, mfano riverside. Haliwezi kubadilishwa baadaye.",
  ),
  kind: "plain",
  format: "slug",
  max: SCHOOL_SLUG_MAX,
};

const PLACE: Field[] = [
  { key: "town", label: t("Town", "Mji"), kind: "plain", max: 60 },
  { key: "region", label: t("Region", "Mkoa"), kind: "plain", max: 60 },
];

const FIRST_CONTACT: Field[] = [
  {
    key: "phone",
    label: t("Phone", "Simu"),
    help: t("With the country code, e.g. +255765408208.", "Pamoja na +255, mfano +255765408208."),
    kind: "plain",
    format: "phone",
    required: true,
  },
  {
    key: "email",
    label: t("Email", "Barua pepe"),
    kind: "plain",
    format: "email",
    required: true,
  },
  {
    key: "address",
    label: t("Where the school is", "Shule ilipo"),
    help: t("Street or landmark, without the region.", "Mtaa au alama ya karibu, bila mkoa."),
    kind: "text",
  },
];

const LOOK: Field[] = [
  {
    key: "tagline",
    label: t("Motto or one-line welcome", "Kauli mbiu au ukaribisho mfupi"),
    help: t("The large words on the home page.", "Maneno makubwa kwenye ukurasa wa mwanzo."),
    kind: "text",
    max: 100,
  },
  {
    key: "intro",
    label: t("About the school in a sentence or two", "Kuhusu shule kwa sentensi moja au mbili"),
    kind: "longtext",
    max: 400,
  },
  {
    key: "color",
    label: t("Colour", "Rangi"),
    kind: "choice",
    options: Object.entries(SCHOOL_COLORS).map(([value, { name }]) => ({ value, label: name })),
  },
];

const PHOTO: Field = {
  key: "imageRef",
  label: t("Main photo", "Picha kuu"),
  help: t(
    "Shown on the school's card on the main JUVIKI page and on its home page.",
    "Huonekana kwenye kadi ya shule katika ukurasa mkuu wa JUVIKI na ukurasa wake wa mwanzo.",
  ),
  kind: "image",
};

/** Adding a school. Photos come later: a school that doesn't exist yet has no photo library. */
export const NEW_SCHOOL_FIELDS: Field[] = [...NAMES, SLUG, ...PLACE, ...FIRST_CONTACT, ...LOOK];

/** Changing one. The phone, email and address are in its website's Contact section by then. */
export const SCHOOL_FIELDS: Field[] = [...NAMES, ...PLACE, ...LOOK, PHOTO];

type Form = { [key: string]: JsonValue };

/** What the first version of a new school's site uses as its main photo. */
const FIRST_PHOTO = "builtin:hero";

/** The "add a school" form as an address and details if it is valid, or null. */
export function parseNewSchool(form: Form): { slug: string; details: SchoolDetails } | null {
  const parsed = objectSchema(NEW_SCHOOL_FIELDS).safeParse(form);
  if (!parsed.success) return null;
  const { slug, ...details } = parsed.data;
  return {
    slug: slug as string,
    details: { ...details, imageRef: FIRST_PHOTO } as unknown as SchoolDetails,
  };
}

/** What `SCHOOL_FIELDS` changes. */
export type ChangedDetails = Omit<SchoolDetails, "phone" | "email" | "address">;

/** The changed details if they are valid, or null. */
export function parseSchoolDetails(form: Form): ChangedDetails | null {
  const parsed = objectSchema(SCHOOL_FIELDS).safeParse(form);
  return parsed.success ? (parsed.data as unknown as ChangedDetails) : null;
}

/*
 * Names a school can't have: the main site's own addresses, subdomains that are used for something
 * else, and words the system uses in place of a school.
 */
const RESERVED = [
  ...["group", "all-schools", "makambako", "juvikischools"],
  ...["pages", "media", "share", "assets", "staff", "auth", "site-check", "api"],
  ...["www", "portal", "admin", "apply", "app", "test", "staging", "dev", "static", "cdn"],
  ...["mail", "email", "webmail", "smtp", "imap", "pop", "mx", "ftp", "sftp", "ssh", "vpn"],
  ...["cpanel", "whm", "webdisk", "autodiscover", "autoconfig", "ns1", "ns2", "db", "traefik"],
];
export const isReservedSchoolSlug = (slug: string) => RESERVED.includes(slug);
