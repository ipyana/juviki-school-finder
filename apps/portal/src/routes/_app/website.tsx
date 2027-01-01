import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { SchoolGuard } from "@/components/data/SchoolGuard";
import type { StaffSession } from "@/lib/portal.functions";

/** Website pages need a content role at one school or more. */
export function requireContentRole({ context }: { context: { session: StaffSession } }) {
  if (context.session.contentSchools.length === 0) throw redirect({ to: "/dashboard" });
}

export const Route = createFileRoute("/_app/website")({
  beforeLoad: ({ context, location }) => {
    requireContentRole({ context });
    if (location.pathname.replace(/\/$/, "") === "/website")
      throw redirect({ to: "/website/sections" });
  },
  component: WebsiteLayout,
});

function WebsiteLayout() {
  const { session } = Route.useRouteContext();
  return (
    <SchoolGuard allowed={session.contentSchools}>
      <Outlet />
    </SchoolGuard>
  );
}
