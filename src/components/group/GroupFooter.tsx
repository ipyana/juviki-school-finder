import { listInWords, schoolTowns } from "@juviki/core/schools";
import { currentPortalUrl } from "@/lib/site-host";
import { Clock, MapPin, Phone } from "lucide-react";

import { Logo } from "@/components/site/Logo";
import { SiteLink } from "@/components/site/SiteLink";
import { useGroupContent } from "@/lib/site-content";
import { useLang } from "@/lib/i18n";
import { shownLinks } from "@/lib/site-links";
import { formatPhone } from "@/lib/schools";

import { SchoolLink } from "./SchoolLink";

/** Footer of the main site only; the school sites keep their own footer. */
export function GroupFooter({ external, onMainPage }: { external: boolean; onMainPage: boolean }) {
  const { site, schools, links: ctx } = useGroupContent();
  const towns = listInWords(schoolTowns(schools));
  const links = shownLinks(site.footerLinks, { ...ctx, onMainPage });
  const { tr } = useLang();
  return (
    <footer className="bg-foreground text-background">
      <div className="h-1.5 bg-linear-to-r from-primary via-sun to-primary" aria-hidden="true" />
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1.6fr]">
        <div>
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-background p-1.5">
              <Logo src={site.branding.logo} className="size-9" />
            </span>
            <span className="font-display text-xl font-semibold">JUVIKI Schools</span>
          </div>
          <p className="mt-5 max-w-sm text-sm leading-6 opacity-75">
            {tr({
              en: `A caring and supportive place where every child can do well. Pre-primary and primary education for families in ${towns.en}, Tanzania.`,
              sw: `Mahali penye upendo na msaada ambapo kila mtoto anaweza kufanya vizuri. Elimu ya awali na ya msingi kwa familia za ${towns.sw}, Tanzania.`,
            })}
          </p>
          <p className="mt-5 inline-flex items-center gap-2 text-sm opacity-75">
            <Clock className="size-4 text-sun" />
            {tr(site.hours)}
          </p>
        </div>

        <div>
          <FooterHeading>{tr(site.footerLinksHeading)}</FooterHeading>
          <ul className="mt-5 space-y-2.5 text-sm">
            {links.map((item, i) => (
              <li key={i}>
                <SiteLink
                  target={item.target}
                  className="opacity-80 hover:text-sun hover:opacity-100"
                >
                  {tr(item.label)}
                </SiteLink>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <FooterHeading>{tr({ en: "Our schools", sw: "Shule zetu" })}</FooterHeading>
          <ul className="mt-5 grid gap-6 text-sm sm:grid-cols-2">
            {schools.map((s) => (
              <li key={s.slug} className="space-y-2">
                <SchoolLink
                  school={s}
                  external={external}
                  className="block font-bold hover:text-sun"
                >
                  {s.name}
                </SchoolLink>
                <span className="flex items-center gap-2 opacity-75">
                  <MapPin className="size-4 text-sun" />
                  {s.town}, {s.region}
                </span>
                <a
                  href={`tel:${s.phone}`}
                  className="flex items-center gap-2 opacity-75 hover:text-sun hover:opacity-100"
                >
                  <Phone className="size-4 text-sun" />
                  {formatPhone(s.phone)}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-background/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-5 text-xs opacity-70">
          <span>
            © {new Date().getFullYear()} JUVIKI Schools.{" "}
            {tr({ en: "All rights reserved.", sw: "Haki zote zimehifadhiwa." })}
          </span>
          <a href={currentPortalUrl()} className="underline underline-offset-4 hover:text-sun">
            {tr({ en: "Staff portal", sw: "Mfumo wa wafanyakazi" })}
          </a>
        </div>
      </div>
    </footer>
  );
}

function FooterHeading({ children }: { children: string }) {
  return (
    <h2 className="font-sans text-sm font-bold uppercase tracking-[0.2em] text-sun">{children}</h2>
  );
}
