import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";

import { getSchool, type SchoolSlug } from "./schools";

/** The school group's own web address; each school's site is served from <slug>.<ROOT_DOMAIN>. */
export const ROOT_DOMAIN = "juvikischools.ac.tz";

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
