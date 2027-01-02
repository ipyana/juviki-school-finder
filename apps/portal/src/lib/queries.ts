import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import type { SchoolContent } from "@juviki/core/cms-types";
import type { SchoolSlug } from "@juviki/core/schools";
import type { VisitPeriod } from "@juviki/core/visits";
import {
  getCmsContent,
  getDashboard,
  getLibrary,
  getSitePages,
  getStaffSession,
  getVisits,
  listApplications,
  listEnquiries,
} from "@/lib/portal.functions";

export type CmsContent = SchoolContent;

export const staffSessionQuery = queryOptions({
  queryKey: ["staff", "session"],
  queryFn: () => getStaffSession(),
});

export const applicationsQuery = queryOptions({
  queryKey: ["staff", "applications"],
  queryFn: () => listApplications(),
});

export const enquiriesQuery = queryOptions({
  queryKey: ["staff", "enquiries"],
  queryFn: () => listEnquiries(),
});

export const cmsContentQuery = (school: SchoolSlug) =>
  queryOptions({
    queryKey: ["staff", "cms", school],
    queryFn: () => getCmsContent({ data: { school } }),
  });

/** Under the school's "cms" key, so saving content refreshes it. */
export const sitePagesQuery = (scope: SchoolSlug | "group") =>
  queryOptions({
    queryKey: ["staff", "cms", scope, "pages"],
    queryFn: () => getSitePages({ data: { scope } }),
  });

/** One site's photo library. Every save refreshes it, since it lists where photos are used. */
export const libraryQuery = (scope: SchoolSlug | "group") =>
  queryOptions({
    queryKey: ["staff", "library", scope],
    queryFn: () => getLibrary({ data: { scope } }),
  });

export const dashboardQuery = queryOptions({
  queryKey: ["staff", "dashboard"],
  queryFn: () => getDashboard(),
});

/** The chart keeps showing the last period while another one loads. */
export const visitsQuery = (period: VisitPeriod) =>
  queryOptions({
    queryKey: ["staff", "visits", period],
    queryFn: () => getVisits({ data: { period } }),
    placeholderData: keepPreviousData,
  });
