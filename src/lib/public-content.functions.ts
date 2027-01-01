import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import type { SchoolContent } from "@juviki/core/cms-types";
import type { SiteSections } from "@juviki/core/site-sections";
import { schoolSlugSchema } from "@/lib/form-schemas";

export type PublicSchoolContent = SchoolContent;

/** A school's published news, fees, photos and admissions text for its public pages. */
export const getPublicSchoolContent = createServerFn({ method: "GET" })
  .validator(z.object({ school: schoolSlugSchema }))
  .handler(async ({ data }): Promise<PublicSchoolContent> => {
    const { loadSchoolContent } = await import("@juviki/core/content.server");
    return loadSchoolContent(data.school);
  });

/** The main JUVIKI Schools page's section switches and saved content. */
export const getPublicGroupSections = createServerFn({ method: "GET" }).handler(
  async (): Promise<SiteSections> => {
    const { loadSiteSections } = await import("@juviki/core/content.server");
    return loadSiteSections("group");
  },
);
