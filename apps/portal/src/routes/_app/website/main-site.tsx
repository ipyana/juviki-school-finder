import { createFileRoute, redirect } from "@tanstack/react-router";

import { SectionsEditor, siteSectionsQuery } from "@/components/content/SectionsEditor";
import { PageHeader } from "@/components/data/PageHeader";
import { useLang } from "@/lib/i18n";

export const Route = createFileRoute("/_app/website/main-site")({
  head: () => ({ meta: [{ title: "Main site | JUVIKI Portal" }] }),
  beforeLoad: ({ context }) => {
    if (!context.session.isSuperAdmin) throw redirect({ to: "/dashboard" });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(siteSectionsQuery("group")),
  component: MainSitePage,
});

function MainSitePage() {
  const { tr } = useLang();
  return (
    <div>
      <PageHeader
        title={tr({ en: "Main JUVIKI Schools site", sw: "Tovuti kuu ya JUVIKI Schools" })}
        description={tr({
          en: "The group's own page at juvikischools.ac.tz: the director's message, numbers, logo and more. Only super admins can change it.",
          sw: "Ukurasa wa kundi juvikischools.ac.tz: ujumbe wa mkurugenzi, takwimu, nembo na zaidi. Wasimamizi wakuu pekee wanaweza kuubadilisha.",
        })}
      />
      <SectionsEditor scope="group" />
    </div>
  );
}
