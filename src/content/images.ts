import heroImg from "@/assets/hero-juviki.jpg";
import makambakoImg from "@/assets/school-makambako.jpg";
import riversideImg from "@/assets/school-riverside.jpg";

/** The pictures shipped with the site, by the names the content uses ("builtin:hero"). */
const BUILTIN: Record<string, string> = {
  hero: heroImg,
  makambako: makambakoImg,
  riverside: riversideImg,
};

/** Turns every "builtin:<name>" picture address in the content into a real address. */
export function resolveImages<T>(value: T): T {
  if (typeof value === "string") {
    return (value.startsWith("builtin:") ? (BUILTIN[value.slice(8)] ?? heroImg) : value) as T;
  }
  if (Array.isArray(value)) return value.map(resolveImages) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, resolveImages(v)])) as T;
  }
  return value;
}
