import { queryOptions } from "@tanstack/react-query";

import { EMPTY_CONTENT } from "@juviki/core/cms-types";
import { getPublicGroupSections, getPublicSchoolContent } from "@/lib/public-content.functions";
import type { SchoolSlug } from "@/lib/schools";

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

export const publicGroupSectionsQuery = queryOptions({
  queryKey: ["public-group-sections"],
  // If the database can't be reached, the page still renders with its built-in content.
  queryFn: () =>
    getPublicGroupSections().catch((error: unknown) => {
      console.error("Could not load the main site's content", error);
      return {};
    }),
  staleTime: 5 * 60 * 1000,
});
