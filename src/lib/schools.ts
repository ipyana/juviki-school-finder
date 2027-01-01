import { notFound, useParams } from "@tanstack/react-router";

import makambakoImg from "@/assets/school-makambako.jpg";
import riversideImg from "@/assets/school-riverside.jpg";

import type { Text } from "./i18n";

import { SCHOOL_INFO, SCHOOL_SLUGS, type SchoolInfo, type SchoolSlug } from "@juviki/core/schools";

export type { SchoolSlug };

export interface School extends SchoolInfo {
  /** The school's photo, ready to use in an <img>. */
  image: string;
}

const IMAGES: Record<SchoolSlug, string> = { riverside: riversideImg, juviki: makambakoImg };

export const SCHOOLS: School[] = SCHOOL_SLUGS.map((slug) => ({
  ...SCHOOL_INFO[slug],
  image: IMAGES[slug],
}));

export function getSchool(slug: string | undefined): School | undefined {
  return SCHOOLS.find((s) => s.slug === slug);
}

/** The school whose site the visitor is on; only for components under /$school. */
export function useSchool(): School {
  const params = useParams({ strict: false });
  const school = getSchool(params.school);
  if (!school) throw notFound();
  return school;
}

/**
 * Title and description of a school page, in the browser tab and in shared-link previews. The
 * home page passes no `page`. The preview picture and address come from the `/$school` layout.
 */
export function schoolHead(slug: string, page: string | null, description: string) {
  const school = getSchool(slug);
  const title = school
    ? `${page ? `${page} | ` : ""}${school.name}, ${school.town}`
    : "School not found | JUVIKI Schools";
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ...(school ? [] : [{ name: "robots", content: "noindex" }]),
    ],
  };
}

export const CLASS_OPTIONS: { value: string; label: Text }[] = [
  { value: "Baby Class", label: { en: "Baby Class", sw: "Darasa la Watoto Wadogo (Baby)" } },
  { value: "Middle Class", label: { en: "Middle Class", sw: "Darasa la Kati (Middle)" } },
  { value: "Pre-Unit", label: { en: "Pre-Unit", sw: "Darasa la Awali (Pre-Unit)" } },
  ...["I", "II", "III", "IV", "V", "VI", "VII"].map((n, i) => ({
    value: `Standard ${i + 1}`,
    label: {
      en: `Standard ${n}`,
      sw: `Darasa la ${["Kwanza", "Pili", "Tatu", "Nne", "Tano", "Sita", "Saba"][i] ?? n}`,
    },
  })),
];

/** "+255765408208" -> "+255 765 408 208" for display; the raw value stays in tel: links. */
export function formatPhone(phone: string) {
  return phone.replace(/^(\+\d{3})(\d{3})(\d{3})(\d{3})$/, "$1 $2 $3 $4");
}
