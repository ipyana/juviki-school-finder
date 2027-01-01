/** The school group's own web address. */
export const ROOT_DOMAIN = "juvikischools.ac.tz";

/** What the website answers at /site-check, on every address that reaches it. */
export const SITE_CHECK = "juviki-website";

/**
 * A school's short name in addresses and in the database, e.g. "riverside". The schools are rows
 * of the `sites` table, so any string may be one: look it up before trusting it.
 */
export type SchoolSlug = string;

/** Small letters, numbers and - only; no - at either end. Also what the database accepts. */
export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const SCHOOL_SLUG_MAX = 30;

/**
 * The colours a school's site can have. The tokens are in the website's styles.css
 * ([data-color]); `hex` is the same main colour for pictures drawn on the server.
 * Keys are stored in the database: never rename one.
 */
export const SCHOOL_COLORS = {
  blue: { name: { en: "Blue", sw: "Bluu" }, hex: "#005a82" },
  maroon: { name: { en: "Maroon", sw: "Maruni" }, hex: "#86262b" },
  green: { name: { en: "Green", sw: "Kijani" }, hex: "#01603a" },
  purple: { name: { en: "Purple", sw: "Zambarau" }, hex: "#543a8b" },
  teal: { name: { en: "Teal", sw: "Kijani-bluu" }, hex: "#005c61" },
  brown: { name: { en: "Brown", sw: "Kahawia" }, hex: "#7a3c14" },
} as const;
export type SchoolColor = keyof typeof SCHOOL_COLORS;

/** What super admins fill in about a school; its website starts from this. */
export interface SchoolDetails {
  name: string;
  shortName: string;
  town: string;
  region: string;
  /** The first phone, email and address; staff change them in the website's Contact section. */
  phone: string;
  email: string;
  address: { en: string; sw: string };
  tagline: { en: string; sw: string };
  intro: { en: string; sw: string };
  color: SchoolColor;
  /** The school's main photo: built-in, or from its photo library. */
  imageRef: string;
}

/** The public facts about a school that both apps use. */
export interface SchoolInfo extends SchoolDetails {
  slug: SchoolSlug;
  /**
   * Its site is at <slug>.<ROOT_DOMAIN>. Until that address is set up on the server, the site is
   * at <ROOT_DOMAIN>/<slug>.
   */
  ownAddress: boolean;
}

/** A school as super admins manage it. */
export interface ManagedSchool extends SchoolInfo {
  /** Visitors can see it. */
  isPublished: boolean;
  /** It has been public at some time, so links to it may exist. */
  wasPublished: boolean;
}

/** Start of the web address of a school's pages, without the "/<slug>" they all begin with. */
export const schoolOrigin = (school: Pick<SchoolInfo, "slug" | "ownAddress">) =>
  `https://${school.ownAddress ? `${school.slug}.` : ""}${ROOT_DOMAIN}`;

/**
 * The first two schools. Their rows in `sites` have no details until someone changes them in the
 * portal; until then, and when the database can't be reached, this is what shows.
 */
export const BUILT_IN_SCHOOLS: readonly SchoolInfo[] = [
  {
    slug: "riverside",
    ownAddress: true,
    name: "Riverside Pre and Primary School",
    shortName: "Riverside",
    town: "Mbeya City",
    region: "Mbeya",
    phone: "+255765408208",
    email: "info@riverside.juviki.ac.tz",
    address: {
      en: "Off Uyole Road, near the river, Mbeya City",
      sw: "Karibu na Barabara ya Uyole, kando ya mto, Jiji la Mbeya",
    },
    color: "blue",
    imageRef: "builtin:riverside",
    tagline: {
      en: "A bright beginning in the heart of Mbeya.",
      sw: "Mwanzo mwema katikati ya jiji la Mbeya.",
    },
    intro: {
      en: "Riverside welcomes children from pre-primary to Standard VII in a calm, green setting where every child is known by name.",
      sw: "Riverside inapokea watoto kuanzia elimu ya awali hadi Darasa la Saba katika mazingira tulivu na ya kijani ambapo kila mtoto anajulikana kwa jina.",
    },
  },
  {
    slug: "juviki",
    ownAddress: true,
    name: "Juviki Pre and Primary School",
    shortName: "Juviki Makambako",
    town: "Makambako",
    region: "Njombe",
    phone: "+255655408208",
    email: "info@makambako.juviki.ac.tz",
    address: {
      en: "Along the Njombe Road, Makambako Town",
      sw: "Barabara ya Njombe, Mji wa Makambako",
    },
    color: "maroon",
    imageRef: "builtin:makambako",
    tagline: {
      en: "Growing confident learners in Makambako.",
      sw: "Tunalea wanafunzi wanaojiamini Makambako.",
    },
    intro: {
      en: "Juviki Pre and Primary School gives Makambako families a warm, disciplined school where children learn well and grow in character.",
      sw: "Juviki Pre and Primary School inazipa familia za Makambako shule yenye upendo na nidhamu ambapo watoto hujifunza vizuri na kukua kimaadili.",
    },
  },
];

export const findSchool = <T extends { slug: string }>(schools: readonly T[], slug?: string) =>
  schools.find((s) => s.slug === slug);

/** "Mbeya City" -> "Mbeya": the town as it is said in a sentence. */
const placeOf = (school: Pick<SchoolInfo, "town">) => school.town.replace(/ City$/, "");

/** The towns with a school, each once, e.g. ["Mbeya", "Makambako"]. */
export const schoolTowns = (schools: readonly Pick<SchoolInfo, "town">[]) => [
  ...new Set(schools.map(placeOf)),
];

/** ["A", "B", "C"] -> "A, B and C", in both languages. */
export function listInWords(names: string[]): { en: string; sw: string } {
  const join = (and: string) =>
    names.length < 2
      ? names.join("")
      : `${names.slice(0, -1).join(", ")} ${and} ${names[names.length - 1]}`;
  return { en: join("and"), sw: join("na") };
}
