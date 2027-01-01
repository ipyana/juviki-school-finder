import { createFileRoute } from "@tanstack/react-router";

import { LibraryEditor } from "@/components/content/LibraryEditor";
import { useSchoolScope } from "@/lib/school-scope";

export const Route = createFileRoute("/_app/website/library")({
  head: () => ({ meta: [{ title: "Photo library | JUVIKI Portal" }] }),
  component: LibraryPage,
});

function LibraryPage() {
  const { school } = useSchoolScope();
  return (
    <LibraryEditor
      key={school}
      scope={school}
      description={{
        en: "Every photo uploaded for this school. Upload once, then choose it anywhere. JPEG, PNG or WebP, up to 5 MB each.",
        sw: "Picha zote zilizopakiwa kwa shule hii. Pakia mara moja, kisha uichague popote. JPEG, PNG au WebP, hadi MB 5 kila moja.",
      }}
    />
  );
}
