import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequest, getRequestUrl } from "@tanstack/react-start/server";

import {
  findSchool,
  ROOT_DOMAIN,
  schoolOrigin,
  type SchoolInfo,
  type SchoolSlug,
} from "@juviki/core/schools";

export { ROOT_DOMAIN };

const getHostname = createIsomorphicFn()
  .server(() => new URL(getRequest().url).hostname.toLowerCase())
  .client(() => window.location.hostname.toLowerCase());

const getOrigin = createIsomorphicFn()
  // Behind a proxy the request arrives as http; the forwarded protocol is the visitor's.
  .server(() => getRequestUrl({ xForwardedProto: true }).origin)
  .client(() => window.location.origin);

/** `schools`: the ones visitors can see; only those have an address of their own. */
export function classifyHost(
  hostname: string,
  schools: readonly SchoolInfo[] = [],
): {
  subdomainSchool: SchoolSlug | null;
  onOwnDomain: boolean;
} {
  if (hostname === ROOT_DOMAIN || hostname === `www.${ROOT_DOMAIN}`) {
    return { subdomainSchool: null, onOwnDomain: true };
  }
  if (hostname.endsWith(`.${ROOT_DOMAIN}`)) {
    const school = findSchool(schools, hostname.slice(0, -ROOT_DOMAIN.length - 1));
    return { subdomainSchool: school?.slug ?? null, onOwnDomain: true };
  }
  // Previews and the lovable.app address: schools are reached as /<slug> on the same host.
  return { subdomainSchool: null, onOwnDomain: false };
}

/** A school's site, or "group" for the main JUVIKI Schools site. */
export type SiteId = SchoolSlug | "group";

export function currentHost(schools?: readonly SchoolInfo[]) {
  return classifyHost(getHostname(), schools);
}

type SchoolAddress = Pick<SchoolInfo, "slug" | "ownAddress">;

export const schoolSiteUrl = (school: SchoolAddress) => `${schoolOrigin(school)}/${school.slug}`;

/**
 * Start of the full address of a site's pages, for links read outside the site (previews).
 * Null for the main site.
 */
export function siteOrigin(school: SchoolAddress | null): string {
  if (!currentHost().onOwnDomain) return getOrigin();
  return school ? schoolOrigin(school) : `https://${ROOT_DOMAIN}`;
}

export const MAIN_SITE_URL = `https://${ROOT_DOMAIN}/`;

/** The staff portal, a separate app: website management now, school records later. */
export const PORTAL_URL = `https://portal.${ROOT_DOMAIN}/`;

/**
 * Where "Staff portal" links go from a page on `hostname`: the live portal on the real domain,
 * otherwise the portal running on this computer (VITE_PORTAL_URL, default localhost:8081).
 */
export function portalUrlFor(hostname: string): string {
  if (classifyHost(hostname.toLowerCase()).onOwnDomain) return PORTAL_URL;
  return import.meta.env["VITE_PORTAL_URL"] || "http://localhost:8081/";
}

export function currentPortalUrl(): string {
  return portalUrlFor(getHostname());
}
