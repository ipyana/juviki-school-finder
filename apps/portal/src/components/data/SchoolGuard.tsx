import { SCHOOL_NAMES } from "@juviki/core/schools";
import { ShieldOff } from "lucide-react";
import type { ReactNode } from "react";

import { EmptyState } from "@/components/data/EmptyState";
import { useLang } from "@/lib/i18n";
import { useSchoolScope } from "@/lib/school-scope";

/** Shows the page only when the person has the needed role at the school picked in the top bar. */
export function SchoolGuard({
  allowed,
  children,
}: {
  allowed: readonly string[];
  children: ReactNode;
}) {
  const { tr } = useLang();
  const { school } = useSchoolScope();
  if (allowed.includes(school)) return <>{children}</>;
  return (
    <EmptyState
      icon={ShieldOff}
      title={tr({ en: "Not available for this school", sw: "Haipatikani kwa shule hii" })}
      body={tr({
        en: `Your role at ${SCHOOL_NAMES[school]} doesn't include this page. Switch school in the top bar.`,
        sw: `Nafasi yako katika ${SCHOOL_NAMES[school]} haijumuishi ukurasa huu. Badilisha shule juu.`,
      })}
    />
  );
}
