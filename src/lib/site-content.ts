import { isSectionOn } from "@juviki/core/site-sections";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { applySiteSections, getSchoolSiteContent } from "@/content/school-site";
import { publicSchoolContentQuery } from "@/lib/public-content";
import { useSchool } from "@/lib/schools";

/**
 * The current school's site content with the portal's saved wording applied, plus `on(key)` to
 * check whether staff switched a section off. The `/$school` layout preloads the data.
 */
export function useSiteContent() {
  const school = useSchool();
  const { data: cms } = useSuspenseQuery(publicSchoolContentQuery(school.slug));
  const site = useMemo(
    () => applySiteSections(getSchoolSiteContent(school), cms.sections),
    [school, cms.sections],
  );
  return { school, site, cms, on: (key: string) => isSectionOn(cms.sections, key) };
}
