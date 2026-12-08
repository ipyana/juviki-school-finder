import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";
import type { School } from "@/lib/schools";

import { Crest } from "./Crest";
import { LanguageSwitch } from "./LanguageSwitch";

const NAV = [
  { to: "/$school", exact: true, label: { en: "Home", sw: "Nyumbani" } },
  { to: "/$school/about", exact: false, label: { en: "About", sw: "Kuhusu Sisi" } },
  { to: "/$school/academics", exact: false, label: { en: "Academics", sw: "Taaluma" } },
  { to: "/$school/admissions", exact: false, label: { en: "Admissions", sw: "Udahili" } },
  { to: "/$school/contact", exact: false, label: { en: "Contact", sw: "Mawasiliano" } },
] as const;

export function SchoolHeader({
  school,
  mainSiteUrl,
}: {
  school: School;
  mainSiteUrl: string | null;
}) {
  const { tr } = useLang();
  const allSchools = tr({ en: "All JUVIKI Schools", sw: "Shule zote za JUVIKI" });
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
      <div className="bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-1.5 text-xs font-semibold">
          {mainSiteUrl ? (
            <a href={mainSiteUrl} className="inline-flex items-center gap-1.5 hover:underline">
              <ArrowLeft className="size-3.5" />
              {allSchools}
            </a>
          ) : (
            <Link to="/" className="inline-flex items-center gap-1.5 hover:underline">
              <ArrowLeft className="size-3.5" />
              {allSchools}
            </Link>
          )}
          <LanguageSwitch />
        </div>
      </div>
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-3">
        <Link
          to="/$school"
          params={{ school: school.slug }}
          className="flex min-w-0 items-center gap-3"
        >
          <Crest className="size-11 shrink-0" />
          <span className="min-w-0">
            <span className="block truncate font-display text-lg font-semibold leading-tight">
              {school.name}
            </span>
            <span className="block truncate text-xs font-semibold text-muted-foreground">
              {school.town}, Tanzania
            </span>
          </span>
        </Link>
        <Button
          asChild
          className="shrink-0 rounded-full bg-sun text-sun-foreground hover:bg-sun/85"
        >
          <Link to="/$school/apply" params={{ school: school.slug }}>
            {tr({ en: "Apply online", sw: "Omba nafasi" })}
          </Link>
        </Button>
      </div>
      <nav
        aria-label={tr({ en: "School pages", sw: "Kurasa za shule" })}
        className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2"
      >
        {NAV.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            params={{ school: school.slug }}
            activeOptions={{ exact: item.exact }}
            className="shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-foreground data-[status=active]:bg-primary data-[status=active]:text-primary-foreground"
          >
            {tr(item.label)}
          </Link>
        ))}
      </nav>
    </header>
  );
}
