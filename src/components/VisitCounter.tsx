import { useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";

import type { SiteId } from "@/lib/site-host";
import { startsVisit } from "@/lib/visits";
import { countVisit } from "@/lib/visits.functions";

/**
 * Tells the server when someone starts a visit, for the chart in the staff portal. It runs in the
 * browser, which leaves out most robots. The address says which site it is, so a school counts
 * the same on its own subdomain and under the main address.
 */
export function VisitCounter() {
  const pathname = useRouterState({ select: (s) => s.resolvedLocation?.pathname });
  // Null for a page that doesn't exist.
  const site = useRouterState({
    select: (s): SiteId | null => {
      if (s.matches.some((m) => m.status !== "success")) return null;
      // An address no page matches ends at a layout instead of a page.
      const page = s.matches.at(-1)?.routeId;
      if (!page || page === "__root__" || page === "/$school") return null;
      const school = s.matches.find((m) => m.routeId === "/$school");
      return school ? (school.params as { school: string }).school : "group";
    },
  });

  useEffect(() => {
    if (!site || !pathname) return;
    // The portal's preview, or a program steering the browser.
    if (window.parent !== window || navigator.webdriver) return;
    // A visit that can't be counted must never bother the visitor.
    if (startsVisit(site)) countVisit({ data: { site } }).catch(() => {});
  }, [site, pathname]);

  return null;
}
