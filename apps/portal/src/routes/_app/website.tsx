import { createFileRoute, redirect } from "@tanstack/react-router";
import type { SchoolSlug } from "@juviki/core/schools";

import { WebsiteEditor } from "@/components/website/WebsiteEditor";
import { useLang } from "@/lib/i18n";

export const Route = createFileRoute("/_app/website")({
  head: () => ({ meta: [{ title: "Website | JUVIKI Portal" }] }),
  beforeLoad: ({ context }) => {
    if (context.session.contentSchools.length === 0) throw redirect({ to: "/dashboard" });
  },
  component: Website,
});

function Website() {
  const { tr } = useLang();
  const { session } = Route.useRouteContext();
  return (
    <div>
      <h1 className="text-3xl font-semibold">
        {tr({ en: "Website content", sw: "Taarifa za tovuti" })}
      </h1>
      <div className="mt-4">
        <WebsiteEditor schools={session.contentSchools as SchoolSlug[]} />
      </div>
    </div>
  );
}
