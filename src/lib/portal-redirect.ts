import { portalUrlFor } from "./site-host";

/** The old staff pages now live in the portal; send old links and bookmarks there. */
export function portalRedirect(url: URL): string | null {
  const path = url.pathname;
  if (path === "/auth" || path === "/staff" || path.startsWith("/staff/"))
    return portalUrlFor(url.hostname);
  return null;
}
