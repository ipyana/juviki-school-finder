/** Portal roles. Safe to import in the browser (the schema file is not). */
export const ROLES = ["super_admin", "school_admin", "editor", "admissions_officer"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_NAMES: Record<Role, { en: string; sw: string }> = {
  super_admin: { en: "Super admin", sw: "Msimamizi mkuu" },
  school_admin: { en: "School admin", sw: "Msimamizi wa shule" },
  editor: { en: "Website editor", sw: "Mhariri wa tovuti" },
  admissions_officer: { en: "Admissions officer", sw: "Afisa udahili" },
};

export const ROLE_DESCRIPTIONS: Record<Role, { en: string; sw: string }> = {
  super_admin: {
    en: "Everything, in every school, including users.",
    sw: "Kila kitu, shule zote, pamoja na watumiaji.",
  },
  school_admin: {
    en: "Website, admissions and staff accounts of one school.",
    sw: "Tovuti, udahili na akaunti za wafanyakazi wa shule moja.",
  },
  editor: { en: "The school's website content.", sw: "Maudhui ya tovuti ya shule." },
  admissions_officer: {
    en: "The school's applications and enquiries.",
    sw: "Maombi na maswali ya shule.",
  },
};
