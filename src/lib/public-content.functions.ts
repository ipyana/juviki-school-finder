import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import type { GroupContent, SchoolContent } from "@juviki/core/cms-types";
import type { ExtraPage } from "@juviki/core/site-content/pages";
import { SCHOOL_SLUGS } from "@juviki/core/schools";
import { schoolSlugSchema } from "@/lib/form-schemas";

export type PublicSchoolContent = SchoolContent;

/** A school's published news, fees, photos and admissions text for its public pages. */
export const getPublicSchoolContent = createServerFn({ method: "GET" })
  .validator(z.object({ school: schoolSlugSchema }))
  .handler(async ({ data }): Promise<PublicSchoolContent> => {
    const { loadSchoolContent } = await import("@juviki/core/content.server");
    return loadSchoolContent(data.school);
  });

/** The main JUVIKI Schools site's section switches, saved content and extra pages. */
export const getPublicGroupContent = createServerFn({ method: "GET" }).handler(
  async (): Promise<GroupContent> => {
    const { loadPageLinks, loadSiteSections } = await import("@juviki/core/content.server");
    const [sections, pages] = await Promise.all([
      loadSiteSections("group"),
      loadPageLinks("group"),
    ]);
    return { sections, pages };
  },
);

/** One published extra page of a site, or null when there is none at that address. */
export const getPublicPage = createServerFn({ method: "GET" })
  .validator(z.object({ site: z.enum([...SCHOOL_SLUGS, "group"]), slug: z.string().max(100) }))
  .handler(async ({ data }): Promise<ExtraPage | null> => {
    const { loadPublicPage } = await import("@juviki/core/content.server");
    return loadPublicPage(data.site, data.slug);
  });
