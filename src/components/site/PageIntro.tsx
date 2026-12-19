import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

import { getSchoolSiteContent } from "@/content/school-site";
import { useLang } from "@/lib/i18n";
import { useSchool } from "@/lib/schools";

/** Photo banner with breadcrumb at the top of each inner school page. */
export function PageIntro({
  eyebrow,
  title,
  lead,
}: {
  eyebrow: string;
  title: string;
  lead: string;
}) {
  const school = useSchool();
  const { tr } = useLang();
  const image = getSchoolSiteContent(school).bannerImage;
  return (
    <section className="relative isolate overflow-hidden bg-foreground text-white">
      <img
        src={image}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 -z-20 size-full object-cover"
      />
      <div
        className="absolute inset-0 -z-10 bg-gradient-to-r from-black/85 via-black/65 to-black/35"
        aria-hidden="true"
      />
      <div className="mx-auto max-w-7xl px-5 py-16 sm:py-24">
        <nav aria-label={tr({ en: "Breadcrumb", sw: "Njia" })}>
          <ol className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-white/75">
            <li>
              <Link to="/$school" params={{ school: school.slug }} className="hover:text-sun">
                {tr({ en: "Home", sw: "Nyumbani" })}
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="size-3.5" />
            </li>
            <li aria-current="page" className="text-sun">
              {eyebrow}
            </li>
          </ol>
        </nav>
        <h1 className="mt-5 max-w-3xl text-4xl font-semibold leading-tight text-balance sm:text-5xl">
          {title}
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-white/85">{lead}</p>
      </div>
      <div className="h-1.5 bg-gradient-to-r from-primary via-sun to-primary" aria-hidden="true" />
    </section>
  );
}
