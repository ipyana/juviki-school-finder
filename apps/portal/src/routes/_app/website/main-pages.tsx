import { createFileRoute, redirect } from "@tanstack/react-router";

import { PagesEditor } from "@/components/content/PagesEditor";

export const Route = createFileRoute("/_app/website/main-pages")({
  head: () => ({ meta: [{ title: "JUVIKI extra pages | JUVIKI Portal" }] }),
  beforeLoad: ({ context }) => {
    if (!context.session.isSuperAdmin) throw redirect({ to: "/dashboard" });
  },
  component: MainPagesPage,
});

function MainPagesPage() {
  return (
    <PagesEditor
      scope="group"
      description={{
        en: "Pages you add to juvikischools.ac.tz. Link to them under JUVIKI Schools page › Main menu. Only super admins can change them.",
        sw: "Kurasa unazoongeza kwenye juvikischools.ac.tz. Ziwekee viungo kwenye Ukurasa wa JUVIKI Schools › Menyu kuu. Wasimamizi wakuu pekee wanaweza kuzibadilisha.",
      }}
    />
  );
}
