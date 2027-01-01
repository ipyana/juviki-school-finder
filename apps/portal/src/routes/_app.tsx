import { isSchoolSlug, SCHOOL_SLUGS } from "@juviki/core/schools";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { AppShell } from "@/components/shell/AppShell";
import { staffSessionQuery } from "@/lib/queries";
import { SchoolScopeProvider } from "@/lib/school-scope";

// Only hides the pages: every portal server function checks the person's role again.
export const Route = createFileRoute("/_app")({
  ssr: false,
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.fetchQuery({ ...staffSessionQuery, staleTime: 0 });
    if (!session) throw redirect({ to: "/sign-in" });
    return { session };
  },
  component: AppLayout,
});

function AppLayout() {
  const { session } = Route.useRouteContext();
  // Schools the person can pick in the top bar: any school where they hold a role.
  const held = new Set([...session.contentSchools, ...session.admissionsSchools]);
  const schools = SCHOOL_SLUGS.filter((s) => held.has(s) && isSchoolSlug(s));
  return (
    <SchoolScopeProvider schools={schools}>
      <AppShell session={session}>
        <Outlet />
      </AppShell>
    </SchoolScopeProvider>
  );
}
