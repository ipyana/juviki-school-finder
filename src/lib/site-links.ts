import { isWebUrl } from "@juviki/core/site-content/fields";
import { extraPageId, linkedSchool } from "@juviki/core/site-content/links";
import type { PageLink } from "@juviki/core/site-content/pages";
import type { MenuItem, MenuLink } from "@juviki/core/site-content/school-defaults";
import { findSchool, type SchoolInfo } from "@juviki/core/schools";
import type { LinkProps } from "@tanstack/react-router";

import type { Text } from "./i18n";
import { currentHost, schoolSiteUrl, type SiteId } from "./site-host";

/** Where a saved link leads: a page of this site, or a plain address. */
export type LinkTarget =
  { route: Pick<LinkProps, "to" | "params" | "hash">; exact: boolean } | { href: string };

/** What links are resolved against: the site, its published extra pages and the current page. */
export interface LinkContext {
  site: SiteId;
  pages: PageLink[];
  /** The schools visitors can see, which only the main site links to. */
  schools?: readonly SchoolInfo[];
  /** True on the main JUVIKI page itself, where its links only scroll. */
  onMainPage?: boolean;
}

const SCHOOL_ROUTES: Record<string, LinkProps["to"]> = {
  "site:home": "/$school",
  "site:about": "/$school/about",
  "site:academics": "/$school/academics",
  "site:admissions": "/$school/admissions",
  "site:apply": "/$school/apply",
  "site:contact": "/$school/contact",
};

/** The parts of the main JUVIKI page; "top" is the page itself. */
const MAIN_PAGE_PARTS: Record<string, string> = {
  "site:home": "top",
  "site:schools": "schools",
  "site:why": "why",
  "site:about": "about",
  "site:parents": "parents",
  "site:contact": "contact",
};

/** Where a saved link leads, or null when it leads nowhere (a hidden or deleted page or school). */
export function resolveLink(link: string, ctx: LinkContext): LinkTarget | null {
  const { site } = ctx;
  const pageId = extraPageId(link);
  if (pageId) {
    const page = ctx.pages.find((p) => p.id === pageId);
    if (!page) return null;
    return {
      route:
        site === "group"
          ? { to: "/pages/$page", params: { page: page.slug } }
          : { to: "/$school/$page", params: { school: site, page: page.slug } },
      exact: false,
    };
  }
  if (isWebUrl(link)) return { href: link };
  if (site !== "group") {
    const to = SCHOOL_ROUTES[link];
    return to ? { route: { to, params: { school: site } }, exact: link === "site:home" } : null;
  }
  const slug = linkedSchool(link);
  if (slug) {
    const school = findSchool(ctx.schools ?? [], slug);
    if (!school) return null;
    return currentHost().onOwnDomain
      ? { href: schoolSiteUrl(school) }
      : { route: { to: "/$school", params: { school: slug } }, exact: false };
  }
  const part = MAIN_PAGE_PARTS[link];
  if (!part) return null;
  if (ctx.onMainPage) return { href: `#${part}` };
  return { route: part === "top" ? { to: "/" } : { to: "/", hash: part }, exact: true };
}

export interface ShownLink {
  label: Text;
  target: LinkTarget;
}
export interface ShownMenuItem {
  label: Text;
  /** Null for an entry that only opens the links under it. */
  target: LinkTarget | null;
  children: ShownLink[];
}

/** The links that lead somewhere. */
export function shownLinks(links: MenuLink[], ctx: LinkContext): ShownLink[] {
  return links.flatMap(({ label, link }) => {
    const target = resolveLink(link, ctx);
    return target ? [{ label, target }] : [];
  });
}

/** The menu without entries that lead nowhere and have nothing under them. */
export function shownMenu(items: MenuItem[], ctx: LinkContext): ShownMenuItem[] {
  return items
    .map((item) => ({
      label: item.label,
      target: resolveLink(item.link, ctx),
      children: shownLinks(item.children, ctx),
    }))
    .filter((item) => item.target || item.children.length > 0);
}

/** With more entries than this, the menu needs a wider screen before it fits beside the logo. */
export const FITS_LAPTOP = 5;

/** Classes that show the menu bar, and hide the menu button, once the screen is wide enough. */
export function menuWidths(items: ShownMenuItem[]) {
  return items.length > FITS_LAPTOP
    ? { bar: "hidden xl:flex", button: "xl:hidden" }
    : { bar: "hidden lg:flex", button: "lg:hidden" };
}
