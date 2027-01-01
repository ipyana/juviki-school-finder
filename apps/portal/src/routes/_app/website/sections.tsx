import { createFileRoute } from "@tanstack/react-router";

import { SectionsEditor } from "@/components/content/SectionsEditor";
import { PageHeader } from "@/components/data/PageHeader";
import { useLang } from "@/lib/i18n";
import { useSchoolScope } from "@/lib/school-scope";

export const Route = createFileRoute("/_app/website/sections")({
  head: () => ({ meta: [{ title: "Pages and sections | JUVIKI Portal" }] }),
  component: SectionsPage,
});

function SectionsPage() {
  const { tr } = useLang();
  const { school } = useSchoolScope();
  return (
    <div>
      <PageHeader
        title={tr({ en: "Pages and sections", sw: "Kurasa na sehemu" })}
        description={tr({
          en: "Switch parts of the school website on or off, and edit what each one says and shows.",
          sw: "Washa au zima sehemu za tovuti ya shule, na uhariri kila sehemu inachosema na kuonyesha.",
        })}
      />
      <SectionsEditor key={school} scope={school} />
    </div>
  );
}
