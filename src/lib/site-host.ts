import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";

import { getSchool, type SchoolSlug } from "./schools";

import { ROOT_DOMAIN } from "@juviki/core/schools";

export { ROOT_DOMAIN };

const getHostname = createIsomorphicFn()
  .server(() => new URL(getRequest().url).hostname.toLowerCase())
  .client(() => window.location.hostname.toLowerCase());

export function classifyHost(hostname: string): {
  subdomainSchool: SchoolSlug | null;
  onOwnDomain: boolean;
} {
  if (hostname === ROOT_DOMAIN || hostname === `www.${ROOT_DOMAIN}`) {
    return { subdomainSchool: null, onOwnDomain: true };
  }
  if (hostname.endsWith(`.${ROOT_DOMAIN}`)) {
    const school = getSchool(hostname.slice(0, -ROOT_DOMAIN.length - 1));
    return { subdomainSchool: school?.slug ?? null, onOwnDomain: true };
  }
  // Previews and the lovable.app address: schools are reached as /<slug> on the same host.
  return { subdomainSchool: null, onOwnDomain: false };
}

export function currentHost() {
  return classifyHost(getHostname());
}

export function schoolSiteUrl(slug: SchoolSlug) {
  return `https://${slug}.${ROOT_DOMAIN}/${slug}`;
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
