import { listInWords, schoolTowns } from "@juviki/core/schools";
import { safeWebUrl } from "@juviki/core/site-content/fields";
import { Link } from "@tanstack/react-router";
import { currentPortalUrl } from "@/lib/site-host";
import {
  Clock,
  Facebook,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Youtube,
} from "lucide-react";

import type { SchoolSiteContent } from "@/content/school-site";
import { useLang, type Text } from "@/lib/i18n";
import { formatPhone, useSchools, type School } from "@/lib/schools";
import type { ShownLink } from "@/lib/site-links";

import { Logo } from "./Logo";
import { SiteLink } from "./SiteLink";

/** Site footer; pass `school` on a school's own site to show its links and contact details. */
export function SiteFooter({
  school,
  contact = null,
  logo = "",
  links = [],
  linksHeading,
}: {
  school?: School;
  contact?: SchoolSiteContent["contact"] | null;
  logo?: string;
  links?: ShownLink[];
  linksHeading?: Text;
}) {
  const { tr } = useLang();
  const schools = useSchools();
  const towns = listInWords(schoolTowns(schools));
  const social = contact
    ? [
        { href: safeWebUrl(contact.social.facebook), label: "Facebook", Icon: Facebook },
        { href: safeWebUrl(contact.social.instagram), label: "Instagram", Icon: Instagram },
        { href: safeWebUrl(contact.social.youtube), label: "YouTube", Icon: Youtube },
        { href: safeWebUrl(contact.social.whatsapp), label: "WhatsApp", Icon: MessageCircle },
      ].filter((s) => s.href)
    : [];

  return (
    <footer className="bg-foreground text-background">
      <div className="h-1.5 bg-gradient-to-r from-primary via-sun to-primary" aria-hidden="true" />
      <div
        className={
          school
            ? "mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1.1fr_1.3fr]"
            : "mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:grid-cols-2"
        }
      >
        <div>
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-background p-1.5">
              <Logo src={logo} className="size-9" />
            </span>
            <span className="font-display text-xl font-semibold">
              {school ? school.shortName : "JUVIKI Schools"}
            </span>
          </div>
          <p className="mt-5 max-w-sm text-sm leading-6 opacity-75">
            {school
              ? tr(school.intro)
              : tr({
                  en: `Pre-primary and primary education for families in ${towns.en}, Tanzania.`,
                  sw: `Elimu ya awali na ya msingi kwa familia za ${towns.sw}, Tanzania.`,
                })}
          </p>
          {social.length > 0 ? (
            <ul className="mt-6 flex gap-2">
              {social.map(({ href, label, Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    aria-label={label}
                    className="grid size-9 place-items-center rounded-full bg-background/10 transition-colors hover:bg-sun hover:text-sun-foreground"
                  >
                    <Icon className="size-4" />
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        {school ? (
          <div>
            {linksHeading ? <FooterHeading>{tr(linksHeading)}</FooterHeading> : null}
            <ul className="mt-5 space-y-2.5 text-sm">
              {links.map((item, i) => (
                <li key={i}>
                  <SiteLink
                    target={item.target}
                    className="opacity-75 transition-opacity hover:text-sun hover:opacity-100"
                  >
                    {tr(item.label)}
                  </SiteLink>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div>
          <FooterHeading>{tr({ en: "Our schools", sw: "Shule zetu" })}</FooterHeading>
          <ul
            className={school ? "mt-5 space-y-4 text-sm" : "mt-5 grid gap-4 text-sm sm:grid-cols-2"}
          >
            {schools.map((s) => (
              <li key={s.slug}>
                <Link
                  to="/$school"
                  params={{ school: s.slug }}
                  className="font-bold hover:text-sun"
                >
                  {s.name}
                </Link>
                <span className="block opacity-75">
                  {s.town} ·{" "}
                  <a href={`tel:${s.phone}`} className="hover:underline">
                    {formatPhone(s.phone)}
                  </a>
                </span>
              </li>
            ))}
          </ul>
        </div>

        {school && contact ? (
          <div>
            <FooterHeading>{tr({ en: "Get in touch", sw: "Wasiliana nasi" })}</FooterHeading>
            <ul className="mt-5 space-y-3.5 text-sm">
              <li className="flex gap-3">
                <MapPin className="mt-0.5 size-4 shrink-0 text-sun" />
                <span className="opacity-75">
                  {tr(contact.address)}, {school.region}
                </span>
              </li>
              <li className="flex gap-3">
                <Phone className="mt-0.5 size-4 shrink-0 text-sun" />
                <a href={`tel:${school.phone}`} className="opacity-75 hover:opacity-100">
                  {formatPhone(school.phone)}
                </a>
              </li>
              <li className="flex gap-3">
                <Mail className="mt-0.5 size-4 shrink-0 text-sun" />
                <a
                  href={`mailto:${contact.email}`}
                  className="break-all opacity-75 hover:opacity-100"
                >
                  {contact.email}
                </a>
              </li>
              <li className="flex gap-3">
                <Clock className="mt-0.5 size-4 shrink-0 text-sun" />
                <span className="opacity-75">{tr(contact.hours)}</span>
              </li>
            </ul>
          </div>
        ) : null}
      </div>
      <div className="border-t border-background/15">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-5 py-5 text-xs opacity-70 sm:flex-row">
          <span>
            © {new Date().getFullYear()} JUVIKI Schools.{" "}
            {tr({ en: "All rights reserved.", sw: "Haki zote zimehifadhiwa." })}
          </span>
          <a href={currentPortalUrl()} className="underline underline-offset-2 hover:text-sun">
            {tr({ en: "Staff portal", sw: "Mfumo wa wafanyakazi" })}
          </a>
        </div>
      </div>
    </footer>
  );
}

function FooterHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="font-sans text-sm font-bold uppercase tracking-[0.18em] text-sun">{children}</h2>
  );
}
