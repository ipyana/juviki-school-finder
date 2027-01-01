/**
 * Permanent redirects for the old Makambako school slug, kept so old links and bookmarks
 * still reach the school after its slug became "juviki".
 */
const OLD_HOST = "makambako.juvikischools.ac.tz";
const NEW_HOST = "juviki.juvikischools.ac.tz";

export function legacySchoolRedirect(url: URL): string | null {
  const host = url.hostname.toLowerCase();
  const path = url.pathname;

  if (host === OLD_HOST) {
    const nextPath = path === "/" ? "/juviki" : path.replace(/^\/makambako(?=\/|$)/, "/juviki");
    return `https://${NEW_HOST}${nextPath}${url.search}`;
  }

  if (path === "/makambako" || path.startsWith("/makambako/")) {
    const nextPath = path.replace(/^\/makambako(?=\/|$)/, "/juviki");
    return `${nextPath}${url.search}`;
  }

  return null;
}
