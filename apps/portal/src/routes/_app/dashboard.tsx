import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { FileText, Image, Inbox, MessageSquare, type LucideIcon } from "lucide-react";

import { useLang, type Text } from "@/lib/i18n";
import { dashboardQuery } from "@/lib/queries";

export const Route = createFileRoute("/_app/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard | JUVIKI Portal" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(dashboardQuery),
  component: Dashboard,
});

function Dashboard() {
  const { tr } = useLang();
  const { session } = Route.useRouteContext();
  const { data } = useSuspenseQuery(dashboardQuery);
  const noRole = session.contentSchools.length === 0 && session.admissionsSchools.length === 0;

  const tiles: {
    value: number | null;
    label: Text;
    icon: LucideIcon;
    to: "/admissions/applications" | "/admissions/enquiries" | "/website/news" | "/website/photos";
  }[] = [
    {
      value: data.applications,
      label: { en: "Applications, last 30 days", sw: "Maombi, siku 30 zilizopita" },
      icon: Inbox,
      to: "/admissions/applications",
    },
    {
      value: data.enquiries,
      label: { en: "Enquiries, last 30 days", sw: "Maswali, siku 30 zilizopita" },
      icon: MessageSquare,
      to: "/admissions/enquiries",
    },
    {
      value: data.news,
      label: { en: "Published news", sw: "Taarifa zilizochapishwa" },
      icon: FileText,
      to: "/website/news",
    },
    {
      value: data.photos,
      label: { en: "Published photos", sw: "Picha zilizochapishwa" },
      icon: Image,
      to: "/website/photos",
    },
  ];

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold">
        {tr({ en: "Welcome", sw: "Karibu" })}
        {session.name && session.name !== session.email ? `, ${session.name}` : ""}
      </h1>
      {noRole ? (
        <p role="alert" className="mt-6 rounded-xl border border-destructive/40 bg-card p-5">
          {tr({
            en: "This account has no role at any school yet. Ask a super admin to give you access.",
            sw: "Akaunti hii bado haina jukumu katika shule yoyote. Muombe msimamizi mkuu akupe ruhusa.",
          })}
        </p>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tiles
            .filter((tile) => tile.value !== null)
            .map((tile) => (
              <Link
                key={tile.label.en}
                to={tile.to}
                className="rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary"
              >
                <tile.icon className="size-5 text-primary" aria-hidden="true" />
                <p className="mt-3 font-display text-3xl font-semibold">{tile.value}</p>
                <p className="mt-1 text-sm text-muted-foreground">{tr(tile.label)}</p>
              </Link>
            ))}
        </div>
      )}
    </div>
  );
}
