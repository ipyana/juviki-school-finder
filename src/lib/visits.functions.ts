import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { siteSlugSchema } from "@/lib/form-schemas";

/** Counts one visit to a site visitors can see. Stores nothing about who it was. */
export const countVisit = createServerFn({ method: "POST" })
  .validator(z.object({ site: siteSlugSchema }))
  .handler(async ({ data }) => {
    const { getRequestHeader } = await import("@tanstack/react-start/server");
    const { isRobot } = await import("@juviki/core/visits");
    if (isRobot(getRequestHeader("user-agent"))) return;
    const { isSitePublic } = await import("@juviki/core/sites.server");
    if (!(await isSitePublic(data.site))) return;
    const { addVisit } = await import("@juviki/core/visits.server");
    await addVisit(data.site);
  });
