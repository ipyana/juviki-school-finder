import { queryOptions } from "@tanstack/react-query";

import type { SchoolContent } from "@juviki/core/cms-types";
import type { SchoolSlug } from "@juviki/core/schools";
import {
  getCmsContent,
  getDashboard,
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

export const dashboardQuery = queryOptions({
  queryKey: ["staff", "dashboard"],
  queryFn: () => getDashboard(),
});
