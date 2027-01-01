/*
 * Links staff choose in the portal: a page of the website, an extra page, or another website.
 * They are stored as short codes, not addresses, so a link keeps working when a page's address
 * changes and disappears by itself when the page is hidden or deleted.
 *
 *   "site:about"     a built-in page, or a part of the main JUVIKI page
 *   "page:<id>"      an extra page (site_pages)
 *   "school:<slug>"  a school's site, from the main site
 *   "https://..."    another website
 *
 * Codes are stored in the database: never rename one.
 */
import { isWebUrl, type Text } from "./fields";

/** "school": each school's own site. "group": the main JUVIKI Schools site. */
export type SiteScope = "school" | "group";

const target = (value: string, en: string, sw: string) => ({ value, label: { en, sw } as Text });

/** The built-in places a link can go, for each kind of site; the main site's can go to schools too. */
export const LINK_TARGETS: Record<SiteScope, { value: string; label: Text }[]> = {
  school: [
    target("site:home", "Home page", "Ukurasa wa mwanzo"),
    target("site:about", "About us", "Kuhusu sisi"),
    target("site:academics", "Academics", "Taaluma"),
    target("site:admissions", "Admissions", "Udahili"),
    target("site:apply", "Online application", "Maombi mtandaoni"),
    target("site:contact", "Contact", "Mawasiliano"),
  ],
  group: [
    target("site:home", "Top of the main page", "Juu ya ukurasa mkuu"),
    target("site:schools", "Our schools", "Shule zetu"),
    target("site:why", "Why JUVIKI", "Kwa nini JUVIKI"),
    target("site:about", "About JUVIKI", "Kuhusu JUVIKI"),
    target("site:parents", "Parents' words", "Maneno ya wazazi"),
    target("site:contact", "Contact", "Mawasiliano"),
  ],
};

const EXTRA_PAGE = /^page:([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/;

/** The extra page's id when the link goes to one. */
export const extraPageId = (link: string): string | null => EXTRA_PAGE.exec(link)?.[1] ?? null;

export const extraPageLink = (id: string) => `page:${id}`;

const SCHOOL = /^school:([a-z0-9]+(?:-[a-z0-9]+)*)$/;

/** The school's slug when the link goes to a school's site. The school may be hidden or gone. */
export const linkedSchool = (link: string): string | null => SCHOOL.exec(link)?.[1] ?? null;

export const schoolLink = (slug: string) => `school:${slug}`;

/** True for a link this kind of site may have; anything else (like "javascript:") is refused. */
export function isSiteLink(scope: SiteScope, link: string): boolean {
  return (
    LINK_TARGETS[scope].some((t) => t.value === link) ||
    extraPageId(link) !== null ||
    (scope === "group" && linkedSchool(link) !== null) ||
    isWebUrl(link)
  );
}
