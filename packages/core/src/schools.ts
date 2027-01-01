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
