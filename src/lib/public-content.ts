import { queryOptions } from "@tanstack/react-query";

import { getPublicSchoolContent, type PublicSchoolContent } from "@/lib/public-content.functions";
import type { SchoolSlug } from "@/lib/schools";

const EMPTY_CONTENT: PublicSchoolContent = { admissions: null, news: [], fees: [], photos: [] };

export const publicSchoolContentQuery = (school: SchoolSlug) =>
  queryOptions({
    queryKey: ["public-school-content", school],
    // If the CMS can't be reached, pages still render with their built-in content.
    queryFn: () =>
      getPublicSchoolContent({ data: { school } }).catch((error: unknown) => {
        console.error("Could not load school content", error);
        return EMPTY_CONTENT;
      }),
    // Private photo links last one hour; refresh them well before they expire.
    staleTime: 15 * 60 * 1000,
  });
