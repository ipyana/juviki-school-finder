import { createFileRoute } from "@tanstack/react-router";

import { PagesEditor } from "@/components/content/PagesEditor";
import { useSchoolScope } from "@/lib/school-scope";

export const Route = createFileRoute("/_app/website/pages")({
  head: () => ({ meta: [{ title: "Extra pages | JUVIKI Portal" }] }),
  component: ExtraPagesPage,
});

function ExtraPagesPage() {
  const { school } = useSchoolScope();
  return (
    <PagesEditor
      key={school}
      scope={school}
      description={{
        en: "Pages you add to the school website. Link to them under Pages and sections › Main menu.",
        sw: "Kurasa unazoongeza kwenye tovuti ya shule. Ziwekee viungo kwenye Kurasa na sehemu › Menyu kuu.",
      }}
    />
  );
}
