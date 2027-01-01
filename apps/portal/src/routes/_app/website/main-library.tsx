import { createFileRoute, redirect } from "@tanstack/react-router";

import { LibraryEditor } from "@/components/content/LibraryEditor";

export const Route = createFileRoute("/_app/website/main-library")({
  head: () => ({ meta: [{ title: "JUVIKI photo library | JUVIKI Portal" }] }),
  beforeLoad: ({ context }) => {
    if (!context.session.isSuperAdmin) throw redirect({ to: "/dashboard" });
  },
  component: MainLibraryPage,
});

function MainLibraryPage() {
  return (
    <LibraryEditor
      scope="group"
      description={{
        en: "Photos uploaded for juvikischools.ac.tz. Its pages can also use photos from each school's library. Only super admins see these.",
        sw: "Picha zilizopakiwa kwa juvikischools.ac.tz. Kurasa zake zinaweza pia kutumia picha za maktaba ya kila shule. Wasimamizi wakuu pekee wanaziona.",
      }}
    />
  );
}
