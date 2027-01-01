import { queryOptions } from "@tanstack/react-query";

import type { SchoolContent } from "@juviki/core/cms-types";
import type { SchoolSlug } from "@juviki/core/schools";
import {
  getCmsContent,
  getDashboard,
  getSitePages,
  getStaffSession,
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

export const dashboardQuery = queryOptions({
  queryKey: ["staff", "dashboard"],
  queryFn: () => getDashboard(),
});
