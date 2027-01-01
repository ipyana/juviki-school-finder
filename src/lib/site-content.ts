import { isSectionOn } from "@juviki/core/site-sections";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { getSchoolSiteContent } from "@/content/school-site";
import { getGroupSiteContent } from "@/content/group-site";
import { publicGroupSectionsQuery, publicSchoolContentQuery } from "@/lib/public-content";
import { useSchool } from "@/lib/schools";

/**
 * The current school's site content with the portal's saved wording applied, plus `on(key)` to
 * check whether staff switched a section off. The `/$school` layout preloads the data.
 */
export function useSiteContent() {
  const school = useSchool();
  const { data: cms } = useSuspenseQuery(publicSchoolContentQuery(school.slug));
  const site = useMemo(() => getSchoolSiteContent(school, cms.sections), [school, cms.sections]);
  return { school, site, cms, on: (key: string) => isSectionOn(cms.sections, key) };
}

/** The main JUVIKI Schools page's content with saved changes applied; preloaded by its route. */
export function useGroupContent() {
  const { data: sections } = useSuspenseQuery(publicGroupSectionsQuery);
  const site = useMemo(() => getGroupSiteContent(sections), [sections]);
  return { site, on: (key: string) => isSectionOn(sections, key) };
}
