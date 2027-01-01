import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import {
  FileText,
  Inbox,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  type LucideIcon,
} from "lucide-react";

import { Crest } from "@/components/Crest";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { useLang, type Text } from "@/lib/i18n";
import { staffSessionQuery } from "@/lib/queries";
import type { StaffSession } from "@/lib/portal.functions";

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

interface NavItem {
  to: "/dashboard" | "/website" | "/applications" | "/enquiries";
  label: Text;
  icon: LucideIcon;
  visible: (s: StaffSession) => boolean;
}

/** The portal's sections. New modules (staff profiles, pages, student records) are added here. */
const NAV: NavItem[] = [
  {
    to: "/dashboard",
    label: { en: "Dashboard", sw: "Dashibodi" },
    icon: LayoutDashboard,
    visible: () => true,
  },
  {
    to: "/website",
    label: { en: "Website", sw: "Tovuti" },
    icon: FileText,
    visible: (s) => s.contentSchools.length > 0,
  },
  {
    to: "/applications",
    label: { en: "Applications", sw: "Maombi ya nafasi" },
    icon: Inbox,
    visible: (s) => s.admissionsSchools.length > 0,
  },
  {
    to: "/enquiries",
    label: { en: "Enquiries", sw: "Maswali" },
    icon: MessageSquare,
    visible: (s) => s.admissionsSchools.length > 0,
  },
];

function AppLayout() {
  const { session } = Route.useRouteContext();
  const { tr } = useLang();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await authClient.signOut();
    navigate({ to: "/sign-in", replace: true });
  }

  return (
    <div className="min-h-screen bg-background text-foreground md:grid md:grid-cols-[15rem_1fr]">
      <aside className="border-b border-border bg-card md:sticky md:top-0 md:h-screen md:border-r md:border-b-0">
        <div className="flex items-center justify-between gap-3 px-5 py-4 md:block">
          <Link to="/dashboard" className="flex items-center gap-3">
            <Crest className="size-9 shrink-0" />
            <span className="font-display text-lg font-semibold">JUVIKI Portal</span>
          </Link>
          <div className="md:hidden">
            <LanguageSwitch />
          </div>
        </div>
        <nav
          aria-label={tr({ en: "Portal sections", sw: "Sehemu za mfumo" })}
          className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:pb-0"
        >
          {NAV.filter((item) => item.visible(session)).map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold text-muted-foreground hover:bg-secondary hover:text-foreground"
              activeProps={{ className: "bg-secondary text-foreground" }}
            >
              <item.icon className="size-4" aria-hidden="true" />
              {tr(item.label)}
            </Link>
          ))}
        </nav>
      </aside>

      <div className="min-w-0">
        <header className="flex items-center justify-end gap-3 border-b border-border bg-card px-5 py-3">
          <span className="truncate text-sm text-muted-foreground">{session.email}</span>
          <span className="hidden md:inline-flex">
            <LanguageSwitch />
          </span>
          <Button variant="outline" size="sm" onClick={signOut}>
            <LogOut aria-hidden="true" /> {tr({ en: "Sign out", sw: "Ondoka" })}
          </Button>
        </header>
        <main className="mx-auto max-w-6xl px-5 py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
