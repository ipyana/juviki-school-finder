/** The school group's own web address; each school's site is served from <slug>.<ROOT_DOMAIN>. */
export const ROOT_DOMAIN = "juvikischools.ac.tz";

/** Every school, by the slug used in addresses and in the database. */
export const SCHOOL_SLUGS = ["riverside", "juviki"] as const;
export type SchoolSlug = (typeof SCHOOL_SLUGS)[number];

/** Short names for staff screens; the website keeps the full details in its own school list. */
export const SCHOOL_NAMES: Record<SchoolSlug, string> = {
  riverside: "Riverside",
  juviki: "Juviki",
};

export function isSchoolSlug(value: string): value is SchoolSlug {
  return (SCHOOL_SLUGS as readonly string[]).includes(value);
}

/** The public facts about each school that both apps use. */
export interface SchoolInfo {
  slug: SchoolSlug;
  name: string;
  shortName: string;
  town: string;
  region: string;
  phone: string;
  /** Built-in photo of the school. */
  imageRef: string;
  tagline: { en: string; sw: string };
  intro: { en: string; sw: string };
}

export const SCHOOL_INFO: Record<SchoolSlug, SchoolInfo> = {
  riverside: {
    slug: "riverside",
    name: "Riverside Pre and Primary School",
    shortName: "Riverside",
    town: "Mbeya City",
    region: "Mbeya",
    phone: "+255765408208",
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
  juviki: {
    slug: "juviki",
    name: "Juviki Pre and Primary School",
    shortName: "Juviki Makambako",
    town: "Makambako",
    region: "Njombe",
    phone: "+255655408208",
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
};
