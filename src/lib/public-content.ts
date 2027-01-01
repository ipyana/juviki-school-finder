import { queryOptions } from "@tanstack/react-query";

import { EMPTY_CONTENT, type GroupContent } from "@juviki/core/cms-types";
import { BUILT_IN_SCHOOLS, type SchoolInfo, type SchoolSlug } from "@juviki/core/schools";
import { PREVIEW_SLUG } from "@juviki/core/site-content/pages";
import {
  getPublicGroupContent,
  getPublicPage,
  getPublicSchoolContent,
  getPublicSchools,
} from "@/lib/public-content.functions";
import type { SiteId } from "@/lib/site-host";

/** The schools visitors can see. A hidden school isn't here, so its pages answer "not found". */
export const schoolsQuery = queryOptions({
  queryKey: ["public-schools"],
  // If the database can't be reached, the first two schools' pages still render.
  queryFn: () =>
    getPublicSchools().catch((error: unknown): SchoolInfo[] => {
      console.error("Could not load the schools", error);
      return [...BUILT_IN_SCHOOLS];
    }),
  staleTime: 5 * 60 * 1000,
});

export const publicSchoolContentQuery = (school: SchoolSlug) =>
  queryOptions({
    queryKey: ["public-school-content", school],
    // If the database can't be reached, pages still render with their built-in content.
    queryFn: () =>
      getPublicSchoolContent({ data: { school } }).catch((error: unknown) => {
        console.error("Could not load school content", error);
        return EMPTY_CONTENT;
      }),
    staleTime: 5 * 60 * 1000,
  });

export const publicGroupContentQuery = queryOptions({
  queryKey: ["public-group-content"],
  // If the database can't be reached, the page still renders with its built-in content.
  queryFn: () =>
    getPublicGroupContent().catch((error: unknown): GroupContent => {
      console.error("Could not load the main site's content", error);
      return { sections: {}, pages: [] };
    }),
  staleTime: 5 * 60 * 1000,
});

/**
 * An extra page by its address; null when there is none. At the preview address it is always
 * null: the staff portal hands the page over in the browser (PreviewBridge).
 */
export const publicPageQuery = (site: SiteId, slug: string) =>
  queryOptions({
    queryKey: ["public-page", site, slug],
    queryFn: () => (slug === PREVIEW_SLUG ? null : getPublicPage({ data: { site, slug } })),
    staleTime: 5 * 60 * 1000,
  });
