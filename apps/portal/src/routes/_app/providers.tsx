import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

/** Outside services the portal uses. Super admins only; the server checks again. */
export const Route = createFileRoute("/_app/providers")({
  beforeLoad: ({ context, location }) => {
    if (!context.session.isSuperAdmin) throw redirect({ to: "/dashboard" });
    if (location.pathname.replace(/\/$/, "") === "/providers")
      throw redirect({ to: "/providers/email" });
  },
  component: Outlet,
});
