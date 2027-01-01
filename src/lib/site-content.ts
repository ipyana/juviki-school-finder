import { isSectionOn } from "@juviki/core/site-sections";
import { findSchool, type SchoolInfo } from "@juviki/core/schools";
import type { SchoolPageKey } from "@juviki/core/site-content/school-defaults";
import { useSuspenseQuery, type QueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

import { getSchoolSiteContent } from "@/content/school-site";
import { getGroupSiteContent } from "@/content/group-site";
import { publicGroupContentQuery, publicSchoolContentQuery } from "@/lib/public-content";
import { toSchool, useSchool, useSchools } from "@/lib/schools";
import type { LinkContext } from "@/lib/site-links";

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
  const { data } = useSuspenseQuery(publicGroupContentQuery);
  const { sections, pages } = data;
  const schools = useSchools();
  const site = useMemo(() => getGroupSiteContent(sections), [sections]);
  const links: LinkContext = { site: "group", pages, schools };
  return { site, schools, links, on: (key: string) => isSectionOn(sections, key) };
}

/** Loads a school page's tab title and description, for its route's `loader`. */
export const schoolPageLoader =
  (page: SchoolPageKey) =>
  async ({
    context,
    params,
  }: {
    context: { queryClient: QueryClient; schools: SchoolInfo[] };
    params: { school: string };
  }) => {
    const school = findSchool(context.schools, params.school);
    if (!school) return null;
    const cms = await context.queryClient.ensureQueryData(publicSchoolContentQuery(school.slug));
    const { title, description } = getSchoolSiteContent(toSchool(school), cms.sections).pageTitles[
      page
    ];
    return { tabTitle: title, description };
  };
