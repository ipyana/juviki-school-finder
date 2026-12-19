import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import type { SchoolSlug } from "@/lib/schools";
import { schoolSiteUrl } from "@/lib/site-host";

type SchoolPage = "" | "apply" | "contact";

const ROUTES = {
  "": "/$school",
  apply: "/$school/apply",
  contact: "/$school/contact",
} as const;

/**
 * Link to a page of a school's site. On the group's own address it opens the school's
 * subdomain; on previews it is a page of this site.
 */
export function SchoolLink({
  school,
  page = "",
  external,
  className,
  children,
}: {
  school: SchoolSlug;
  page?: SchoolPage;
  external: boolean;
  className?: string;
  children: ReactNode;
}) {
  if (external) {
    const base = schoolSiteUrl(school);
    return (
      <a href={page ? `${base}/${page}` : base} className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link to={ROUTES[page]} params={{ school }} className={className}>
      {children}
    </Link>
  );
}
