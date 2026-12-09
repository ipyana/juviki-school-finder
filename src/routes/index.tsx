import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ArrowRight, BookOpen, HeartHandshake, MapPin, ShieldCheck, Sprout } from "lucide-react";

import heroImg from "@/assets/hero-juviki.jpg";
import { Crest } from "@/components/site/Crest";
import { LanguageSwitch } from "@/components/site/LanguageSwitch";
import { Reveal } from "@/components/site/Reveal";
import { SectionHeading } from "@/components/site/SectionHeading";
import { SiteFooter } from "@/components/site/SiteFooter";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";
import { SCHOOLS, type School } from "@/lib/schools";
import { currentHost, schoolSiteUrl } from "@/lib/site-host";

const TITLE = "JUVIKI Schools | Pre and Primary Schools in Mbeya and Makambako";
const DESCRIPTION =
  "Choose your school: Riverside Pre and Primary School in Mbeya City or Juviki Pre and Primary School in Makambako. Information, admissions and online applications.";

// No og:image here: the bundled hero resolves to a relative URL, so hosting supplies the preview.
export const Route = createFileRoute("/")({
  // A school's subdomain opens that school's site; the main address shows the chooser.
  beforeLoad: () => {
    const host = currentHost();
    if (host.subdomainSchool)
      throw redirect({ to: "/$school", params: { school: host.subdomainSchool } });
    return { onOwnDomain: host.onOwnDomain };
  },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const VALUES = [
  {
    icon: BookOpen,
    title: { en: "Strong foundations", sw: "Msingi imara" },
    body: {
      en: "Reading, writing and numbers taught patiently, step by step.",
      sw: "Kusoma, kuandika na kuhesabu hufundishwa kwa subira, hatua kwa hatua.",
    },
  },
  {
    icon: HeartHandshake,
    title: { en: "Caring teachers", sw: "Walimu wanaojali" },
    body: {
      en: "Teachers who know each child and work closely with parents.",
      sw: "Walimu wanaomfahamu kila mtoto na kushirikiana kwa karibu na wazazi.",
    },
  },
  {
    icon: Sprout,
    title: { en: "Good character", sw: "Maadili mema" },
    body: {
      en: "Respect, honesty and hard work are part of every school day.",
      sw: "Heshima, uaminifu na bidii ni sehemu ya kila siku ya shule.",
    },
  },
  {
    icon: ShieldCheck,
    title: { en: "Safe and happy", sw: "Salama na furaha" },
    body: {
      en: "A secure, clean environment where children love to come.",
      sw: "Mazingira salama na safi ambayo watoto hupenda kuja.",
    },
  },
];

const CARD_CLASS =
  "group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl";

// On the school group's own web address each school opens on its subdomain; elsewhere it is a page of this site.
function SchoolCardLink({
  school,
  external,
  children,
}: {
  school: School;
  external: boolean;
  children: ReactNode;
}) {
  if (external) {
    return (
      <a href={schoolSiteUrl(school.slug)} data-school={school.slug} className={CARD_CLASS}>
        {children}
      </a>
    );
  }
  return (
    <Link
      to="/$school"
      params={{ school: school.slug }}
      data-school={school.slug}
      className={CARD_CLASS}
    >
      {children}
    </Link>
  );
}

function Index() {
  const { tr } = useLang();
  const { onOwnDomain } = Route.useRouteContext();
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="absolute inset-x-0 top-0 z-20">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-4">
          <div className="flex min-w-0 items-center gap-3 text-primary-foreground">
            <span className="shrink-0 rounded-full bg-primary-foreground p-1.5">
              <Crest className="size-8" />
            </span>
            <span className="truncate font-display text-xl font-semibold">JUVIKI Schools</span>
          </div>
          <LanguageSwitch />
        </div>
      </header>

      <main>
        <section className="relative isolate overflow-hidden">
          <img
            src={heroImg}
            alt=""
            fetchPriority="high"
            width={1600}
            height={900}
            className="absolute inset-0 -z-20 size-full object-cover"
          />
          <div className="absolute inset-0 -z-10 bg-linear-to-t from-primary via-primary/75 to-primary/50" />
          <div className="mx-auto max-w-7xl px-5 pb-20 pt-36 text-primary-foreground sm:pb-28 sm:pt-48">
            <p className="hero-rise inline-block rounded-full bg-sun px-4 py-1 text-xs font-bold uppercase tracking-widest text-sun-foreground">
              {tr({ en: "Pre-primary and primary · Tanzania", sw: "Awali na msingi · Tanzania" })}
            </p>
            <h1 className="hero-rise mt-6 max-w-3xl [animation-delay:120ms] text-5xl font-semibold leading-[1.05] text-balance sm:text-7xl">
              {tr({
                en: "Two schools. One caring family.",
                sw: "Shule mbili. Familia moja yenye upendo.",
              })}
            </h1>
            <p className="mt-6 max-w-xl text-lg opacity-90">
              {tr({
                en: "JUVIKI Schools gives children in Mbeya and Makambako a joyful start to learning, from pre-primary through Standard VII.",
                sw: "JUVIKI Schools huwapa watoto wa Mbeya na Makambako mwanzo wenye furaha wa kujifunza, kuanzia elimu ya awali hadi Darasa la Saba.",
              })}
            </p>
            <Button
              asChild
              size="lg"
              className="mt-8 rounded-full bg-sun text-sun-foreground hover:bg-sun/85"
            >
              <a href="#schools">
                {tr({ en: "Choose your school", sw: "Chagua shule yako" })}
                <ArrowRight />
              </a>
            </Button>
          </div>
        </section>

        <section id="schools" className="mx-auto max-w-7xl scroll-mt-8 px-5 py-16 sm:py-24">
          <SectionHeading
            eyebrow={tr({ en: "Our schools", sw: "Shule zetu" })}
            title={tr({ en: "Choose your school", sw: "Chagua shule yako" })}
            lead={tr({
              en: "Each school has its own site with information, admissions and an online application form.",
              sw: "Kila shule ina tovuti yake yenye taarifa, udahili na fomu ya maombi mtandaoni.",
            })}
          />
          <div className="mt-12 grid gap-8 md:grid-cols-2">
            {SCHOOLS.map((s) => (
              <SchoolCardLink key={s.slug} school={s} external={onOwnDomain}>
                <div className="aspect-4/3 overflow-hidden">
                  <img
                    src={s.image}
                    alt=""
                    loading="lazy"
                    width={1200}
                    height={900}
                    className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col p-7">
                  <p className="inline-flex items-center gap-1.5 text-sm font-bold uppercase tracking-widest text-primary">
                    <MapPin className="size-4" />
                    {s.town}
                  </p>
                  <h3 className="mt-2 text-2xl font-semibold text-foreground sm:text-3xl">
                    {s.name}
                  </h3>
                  <p className="mt-3 flex-1 text-muted-foreground">{tr(s.intro)}</p>
                  <span className="mt-6 inline-flex items-center gap-2 self-start rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground">
                    {tr({ en: `Visit ${s.shortName}`, sw: `Tembelea ${s.shortName}` })}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </SchoolCardLink>
            ))}
          </div>
        </section>

        <section className="border-t border-border bg-secondary">
          <div className="mx-auto max-w-7xl px-5 py-16 sm:py-20">
            <SectionHeading
              eyebrow={tr({ en: "Why JUVIKI", sw: "Kwa nini JUVIKI" })}
              title={tr({
                en: "What every JUVIKI child receives",
                sw: "Kila mtoto wa JUVIKI hupata",
              })}
            />
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {VALUES.map((v, i) => (
                <Reveal
                  key={v.title.en}
                  delay={i * 100}
                  className="group rounded-2xl bg-card p-7 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg"
                >
                  <span className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <v.icon className="size-7" />
                  </span>
                  <h3 className="mt-5 text-xl font-semibold">{tr(v.title)}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{tr(v.body)}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
