import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { staffSessionQuery } from "@/lib/staff-queries";

// Only hides the pages: every staff server function checks the person's role again.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.fetchQuery({ ...staffSessionQuery, staleTime: 0 });
    if (!session) throw redirect({ to: "/auth" });
    return { session };
  },
  component: () => <Outlet />,
});
