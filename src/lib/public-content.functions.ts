import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { EMPTY_CONTENT, type GroupContent, type SchoolContent } from "@juviki/core/cms-types";
import type { ExtraPage } from "@juviki/core/site-content/pages";
import type { SchoolInfo } from "@juviki/core/schools";
import { schoolSlugSchema, siteSlugSchema } from "@/lib/form-schemas";

export type PublicSchoolContent = SchoolContent;

/** The schools visitors can see. */
export const getPublicSchools = createServerFn({ method: "GET" }).handler(
  async (): Promise<SchoolInfo[]> => {
    const { loadPublicSchools } = await import("@juviki/core/sites.server");
    return loadPublicSchools();
  },
);

/** A school's published news, fees, photos and admissions text for its public pages; nothing of a hidden school. */
export const getPublicSchoolContent = createServerFn({ method: "GET" })
  .validator(z.object({ school: schoolSlugSchema }))
  .handler(async ({ data }): Promise<PublicSchoolContent> => {
    const { isSitePublic } = await import("@juviki/core/sites.server");
    if (!(await isSitePublic(data.school))) return EMPTY_CONTENT;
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
  .validator(z.object({ site: siteSlugSchema, slug: z.string().max(100) }))
  .handler(async ({ data }): Promise<ExtraPage | null> => {
    const { isSitePublic } = await import("@juviki/core/sites.server");
    if (!(await isSitePublic(data.site))) return null;
    const { loadPublicPage } = await import("@juviki/core/content.server");
    return loadPublicPage(data.site, data.slug);
  });
