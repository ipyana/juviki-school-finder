import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { SchoolGuard } from "@/components/data/SchoolGuard";

export const Route = createFileRoute("/_app/admissions")({
  beforeLoad: ({ context, location }) => {
    if (context.session.admissionsSchools.length === 0) throw redirect({ to: "/dashboard" });
    if (location.pathname.replace(/\/$/, "") === "/admissions") {
      throw redirect({ to: "/admissions/applications" });
    }
  },
  component: AdmissionsLayout,
});

function AdmissionsLayout() {
  const { session } = Route.useRouteContext();
  return (
    <SchoolGuard allowed={session.admissionsSchools}>
      <Outlet />
    </SchoolGuard>
  );
}
