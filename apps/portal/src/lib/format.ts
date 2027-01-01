import { isSchoolSlug, SCHOOL_NAMES } from "@juviki/core/schools";

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/** "+255765408208" -> "+255 765 408 208" for display; the raw value stays in tel: links. */
export function formatPhone(phone: string) {
  return phone.replace(/^(\+\d{3})(\d{3})(\d{3})(\d{3})$/, "$1 $2 $3 $4");
}

export function schoolName(slug: string) {
  return isSchoolSlug(slug) ? SCHOOL_NAMES[slug] : slug;
}
