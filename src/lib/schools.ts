import { notFound, useParams } from "@tanstack/react-router";

import makambakoImg from "@/assets/school-makambako.jpg";
import riversideImg from "@/assets/school-riverside.jpg";

import type { Text } from "./i18n";

import type { SchoolSlug } from "@juviki/core/schools";

export type { SchoolSlug };

export interface School {
  slug: SchoolSlug;
  name: string;
  shortName: string;
  town: string;
  region: string;
  phone: string;
  image: string;
  tagline: Text;
  intro: Text;
}

export const SCHOOLS: School[] = [
  {
    slug: "riverside",
    name: "Riverside Pre and Primary School",
    shortName: "Riverside",
    town: "Mbeya City",
    region: "Mbeya",
    phone: "+255765408208",
    image: riversideImg,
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
    name: "Juviki Pre and Primary School",
    shortName: "Juviki Makambako",
    town: "Makambako",
    region: "Njombe",
    phone: "+255655408208",
    image: makambakoImg,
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

export function schoolHead(slug: string, page: string, description: string) {
  const school = getSchool(slug);
  const title = school
    ? `${page} | ${school.name}, ${school.town}`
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
