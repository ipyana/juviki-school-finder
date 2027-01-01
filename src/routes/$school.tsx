import {
  createFileRoute,
  Link,
  notFound,
  Outlet,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";

import { SchoolHeader } from "@/components/site/SchoolHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { publicSchoolContentQuery } from "@/lib/public-content";
import { getSchool } from "@/lib/schools";
import { useSiteContent } from "@/lib/site-content";
import { currentHost, MAIN_SITE_URL } from "@/lib/site-host";

// Each school's whole site lives under /$school so it can later be served from its own subdomain.
export const Route = createFileRoute("/$school")({
  beforeLoad: () => ({ mainSiteUrl: currentHost().subdomainSchool ? MAIN_SITE_URL : null }),
  loader: async ({ context, params }) => {
    const school = getSchool(params.school);
    if (!school) throw notFound();
    // Section switches and saved wording are needed by the header, footer and every page.
    await context.queryClient.ensureQueryData(publicSchoolContentQuery(school.slug));
    return null;
  },
  component: SchoolLayout,
  notFoundComponent: SchoolNotFound,
  errorComponent: SchoolError,
});

function SchoolLayout() {
  const { school, site } = useSiteContent();
  const { mainSiteUrl } = Route.useRouteContext();
  return (
    <div
      data-school={school.slug}
      className="flex min-h-screen flex-col bg-background text-foreground"
    >
      <SchoolHeader
        school={school}
        mainSiteUrl={mainSiteUrl}
        contact={site.contact}
        logo={site.branding.logo}
      />
      <main className="flex-1">
        <Outlet />
      </main>
      <SiteFooter school={school} contact={site.contact} logo={site.branding.logo} />
    </div>
  );
}

function SchoolNotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5 text-center">
      <div>
        <h1 className="text-3xl font-semibold">School not found / Shule haijapatikana</h1>
        <Link
          to="/"
          className="mt-6 inline-block rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground"
        >
          JUVIKI Schools
        </Link>
      </div>
    </div>
  );
}

function SchoolError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5 text-center">
      <div>
        <h1 className="text-3xl font-semibold">This page didn't load / Ukurasa haujafunguka</h1>
        <button
          type="button"
          onClick={() => {
            router.invalidate();
            reset();
          }}
          className="mt-6 cursor-pointer rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground"
        >
          Try again / Jaribu tena
        </button>
      </div>
    </div>
  );
}
