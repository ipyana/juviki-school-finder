import { queryOptions } from "@tanstack/react-query";

import type { SchoolContent } from "@/lib/cms-types";
import type { SchoolSlug } from "@/lib/schools";
import {
  getCmsContent,
  getStaffSession,
  listApplications,
  listEnquiries,
} from "@/lib/staff.functions";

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
