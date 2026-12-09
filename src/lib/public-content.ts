import { queryOptions } from "@tanstack/react-query";

import { getPublicSchoolContent } from "@/lib/public-content.functions";
import type { SchoolSlug } from "@/lib/schools";

export const publicSchoolContentQuery = (school: SchoolSlug) =>
  queryOptions({
    queryKey: ["public-school-content", school],
    queryFn: () => getPublicSchoolContent({ data: { school } }),
    // Private photo links last one hour; refresh them well before they expire.
    staleTime: 15 * 60 * 1000,
  });
