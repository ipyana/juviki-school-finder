import { findSchool } from "@juviki/core/schools";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { ArrowRight, MapPin, Phone, Quote } from "lucide-react";

import heroImg from "@/assets/hero-juviki.jpg";
import { GroupFooter } from "@/components/group/GroupFooter";
import { GroupHeader } from "@/components/group/GroupHeader";
import { SchoolLink } from "@/components/group/SchoolLink";
import { ContentPhoto } from "@/components/site/ContentPhoto";
import { CountUp } from "@/components/site/CountUp";
import { Crest } from "@/components/site/Crest";
import { ICONS } from "@/components/site/icons";
import { Reveal } from "@/components/site/Reveal";
import { SectionHeading } from "@/components/site/SectionHeading";
import { TestimonialSlider } from "@/components/site/TestimonialSlider";
import { Button } from "@/components/ui/button";
import { getGroupSiteContent } from "@/content/group-site";
import { publicGroupContentQuery } from "@/lib/public-content";
import { useGroupContent } from "@/lib/site-content";
import { useLang } from "@/lib/i18n";
import { formatPhone, pageMeta } from "@/lib/schools";
import { sharePreviewMeta } from "@/lib/share-preview";
import { currentHost } from "@/lib/site-host";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  // A school's subdomain opens that school's site; the main address shows the chooser.
  beforeLoad: ({ context }) => {
    const host = currentHost(context.schools);
    if (host.subdomainSchool)
      throw redirect({ to: "/$school", params: { school: host.subdomainSchool } });
    return { onOwnDomain: host.onOwnDomain };
  },
  loader: async ({ context }) => {
    const { sections } = await context.queryClient.ensureQueryData(publicGroupContentQuery);
    const { branding, pageTitles } = getGroupSiteContent(sections);
    return {
      schools: context.schools,
      logo: branding.logo,
      tabTitle: pageTitles.home.title,
      description: pageTitles.home.description,
    };
  },
  head: ({ loaderData }) =>
    loaderData
      ? {
          meta: [
            ...pageMeta(loaderData.tabTitle.en, loaderData.description.en),
            ...sharePreviewMeta({
              site: "group",
              schools: loaderData.schools,
              path: "/",
              logo: loaderData.logo,
            }),
          ],
        }
      : {},
  component: Index,
});

function Index() {
  const { onOwnDomain } = Route.useRouteContext();
  const { on } = useGroupContent();
  return (
    <div id="top" className="min-h-screen bg-background text-foreground">
      <GroupHeader onMainPage />
      <main>
        {on("group.hero") ? <Hero /> : null}
        {on("group.facts") ? <Facts /> : null}
        {on("group.features") ? <Why /> : null}
        {on("group.schools") ? <Schools external={onOwnDomain} /> : null}
        {on("group.about") ? <About /> : null}
        {on("group.promise") ? <Promise /> : null}
        {on("group.director") ? <Director /> : null}
        {on("group.testimonials") ? <Parents /> : null}
        {on("group.contact") ? <Contact external={onOwnDomain} /> : null}
      </main>
      <GroupFooter external={onOwnDomain} onMainPage />
    </div>
  );
}

function Hero() {
  const { site: C } = useGroupContent();
  const { tr } = useLang();
  return (
    <section className="relative isolate overflow-hidden">
      {/* Pale disc behind the photo cluster. */}
      <div
        className="absolute -right-48 -top-40 -z-10 size-[46rem] rounded-full bg-secondary sm:-right-32"
        aria-hidden="true"
      />
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-12 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:pb-28">
        <div className="relative">
          <span
            className="pointer-events-none absolute -bottom-6 -left-2 -z-10 select-none font-sans text-[6rem] font-black leading-none tracking-tight text-sun/15 sm:-bottom-10 sm:text-[10rem]"
            aria-hidden="true"
          >
            {C.hero.watermark}
          </span>
          <p className="hero-rise inline-block rounded-full bg-sun px-4 py-1 text-xs font-bold uppercase tracking-widest text-sun-foreground">
            {tr(C.hero.eyebrow)}
          </p>
          <h1 className="hero-rise mt-6 text-5xl font-semibold leading-[1.08] text-balance [animation-delay:120ms] sm:text-6xl xl:text-7xl">
            {tr(C.hero.titleStart)}{" "}
            <span className="relative inline-block text-primary">
              {tr(C.hero.titleHighlight)}
              <span
                className="absolute inset-x-0 -bottom-1 h-2 rounded-full bg-sun"
                aria-hidden="true"
              />
            </span>
          </h1>
          <p className="hero-rise mt-7 max-w-xl text-lg text-muted-foreground [animation-delay:240ms]">
            {tr(C.hero.lead)}
          </p>
          <div className="hero-rise mt-9 flex flex-wrap gap-3 [animation-delay:360ms]">
            <Button asChild size="lg" className="rounded-full px-7 font-bold">
              <a href="#schools">
                {tr({ en: "Choose your school", sw: "Chagua shule yako" })}
                <ArrowRight />
              </a>
            </Button>
            <Button
              asChild
              size="lg"
              className="rounded-full bg-sun px-7 font-bold text-sun-foreground hover:bg-sun/85"
            >
              <a href="#schools">{tr({ en: "Apply online", sw: "Omba nafasi" })}</a>
            </Button>
          </div>
        </div>

        <PhotoCluster />
      </div>
    </section>
  );
}

/** Round photos with floating dots, after the reference site's hero. */
function PhotoCluster() {
  const { tr } = useLang();
  const ring = "absolute overflow-hidden rounded-full border-[6px] border-background shadow-xl";
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[34rem]" aria-hidden="false">
      <div className={cn(ring, "left-[6%] top-[4%] size-[56%]")}>
        <img
          src={heroImg}
          alt={tr({ en: "A JUVIKI school at sunrise", sw: "Shule ya JUVIKI alfajiri" })}
          fetchPriority="high"
          className="size-full object-cover"
        />
      </div>
      <div className={cn(ring, "right-[2%] top-[34%] size-[40%]")}>
        <ContentPhoto
          eager
          photo={{
            kind: "photo",
            src: "builtin:riverside",
            alt: { en: "Riverside school, Mbeya", sw: "Shule ya Riverside, Mbeya" },
          }}
        />
      </div>
      <div className={cn(ring, "bottom-[2%] left-[22%] size-[34%]")}>
        <ContentPhoto
          eager
          photo={{
            kind: "photo",
            src: "builtin:makambako",
            alt: { en: "A classroom in Makambako", sw: "Darasa mjini Makambako" },
          }}
        />
      </div>
      <div className={cn(ring, "bottom-[16%] left-0 size-[18%]")}>
        <ContentPhoto
          photo={{
            kind: "mock",
            icon: "book",
            tone: "sun",
            alt: { en: "Learning to read", sw: "Kujifunza kusoma" },
          }}
        />
      </div>
      <span className="float-dot absolute right-[8%] top-[4%] size-[16%] rounded-full bg-sun" />
      <span className="float-dot absolute right-[30%] top-[22%] size-[6%] rounded-full bg-primary [animation-delay:1.5s]" />
      <span className="float-dot absolute bottom-[8%] right-[18%] size-[9%] rounded-full bg-primary/70 [animation-delay:0.8s]" />
      <span className="float-dot absolute left-[2%] top-[0%] size-[7%] rounded-full bg-sun/80 [animation-delay:2.2s]" />
    </div>
  );
}

function Facts() {
  const { site: C } = useGroupContent();
  const { tr } = useLang();
  return (
    <section className="relative z-10 mx-auto -mt-6 max-w-6xl px-5">
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl bg-primary/20 shadow-xl lg:grid-cols-4">
        {C.facts.map((f) => (
          <div
            key={f.label.en}
            className="bg-primary px-6 py-8 text-center text-primary-foreground"
          >
            <p className="font-display text-4xl font-semibold text-sun sm:text-5xl">
              <CountUp value={f.value} suffix={f.suffix} />
            </p>
            <p className="mt-2 text-sm font-semibold opacity-90">{tr(f.label)}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Why() {
  const { site: C } = useGroupContent();
  const { tr } = useLang();
  return (
    <section id="why" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-20 sm:py-28">
      <SectionHeading
        eyebrow={tr(C.featuresHeading.eyebrow)}
        title={tr(C.featuresHeading.title)}
        {...(C.featuresHeading.lead ? { lead: tr(C.featuresHeading.lead) } : {})}
      />
      <div className="mt-14 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {C.features.map((f, i) => {
          const Icon = ICONS[f.icon];
          return (
            <Reveal key={f.title.en} delay={(i % 3) * 100} className="group text-center">
              <span className="mx-auto grid size-20 place-items-center rounded-full bg-sun/25 text-primary transition-all group-hover:-translate-y-1 group-hover:bg-primary group-hover:text-primary-foreground">
                <Icon className="size-9" strokeWidth={1.6} />
              </span>
              <h3 className="mt-5 text-xl font-semibold">{tr(f.title)}</h3>
              <span
                className="mx-auto mt-3 block h-1 w-12 rounded-full bg-primary transition-all group-hover:w-20"
                aria-hidden="true"
              />
              <p className="mx-auto mt-4 max-w-xs text-muted-foreground">{tr(f.body)}</p>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}

function Schools({ external }: { external: boolean }) {
  const { tr } = useLang();
  const { site: C, schools } = useGroupContent();
  return (
    <section id="schools" className="scroll-mt-20 bg-secondary">
      <div className="mx-auto max-w-7xl px-5 py-20 sm:py-28">
        <SectionHeading
          eyebrow={tr(C.schoolsHeading.eyebrow)}
          title={tr(C.schoolsHeading.title)}
          {...(C.schoolsHeading.lead ? { lead: tr(C.schoolsHeading.lead) } : {})}
        />
        <div
          className={cn("mt-14 grid gap-10 md:grid-cols-2", schools.length > 2 && "lg:grid-cols-3")}
        >
          {schools.map((s, i) => (
            <Reveal
              key={s.slug}
              delay={i * 120}
              className="group flex flex-col rounded-[2rem] bg-card p-4 shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl"
            >
              <div data-color={s.color} className="flex flex-1 flex-col">
                <div className="relative aspect-4/3 overflow-hidden rounded-t-[1.5rem] rounded-b-[45%]">
                  <img
                    src={s.image}
                    alt={s.name}
                    loading="lazy"
                    width={1200}
                    height={900}
                    className="size-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <span className="absolute left-5 top-5 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-primary-foreground shadow">
                    <MapPin className="size-3.5" />
                    {s.town}
                  </span>
                </div>
                <div className="flex flex-1 flex-col px-4 pb-4 pt-6 text-center sm:px-8">
                  <Crest className="relative z-10 mx-auto -mt-14 size-16 rounded-full bg-card p-2 shadow-md" />
                  <h3 className="mt-4 text-2xl font-semibold sm:text-3xl">{s.name}</h3>
                  <p className="mt-2 font-display text-lg italic text-primary">{tr(s.tagline)}</p>
                  <p className="mt-3 flex-1 text-muted-foreground">{tr(s.intro)}</p>
                  <a
                    href={`tel:${s.phone}`}
                    className="mt-5 inline-flex items-center justify-center gap-2 text-sm font-bold text-foreground/80 hover:text-primary"
                  >
                    <Phone className="size-4 text-primary" />
                    {formatPhone(s.phone)}
                  </a>
                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <SchoolLink
                      school={s}
                      external={external}
                      className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold text-primary-foreground transition-opacity hover:opacity-90"
                    >
                      {tr({ en: `Visit ${s.shortName}`, sw: `Tembelea ${s.shortName}` })}
                      <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                    </SchoolLink>
                    <SchoolLink
                      school={s}
                      page="apply"
                      external={external}
                      className="inline-flex items-center gap-2 rounded-full border-2 border-primary px-6 py-2.5 text-sm font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                    >
                      {tr({ en: "Apply", sw: "Omba nafasi" })}
                    </SchoolLink>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function About() {
  const { site: C } = useGroupContent();
  const { tr } = useLang();
  return (
    <section
      id="about"
      className="mx-auto max-w-7xl scroll-mt-24 overflow-x-clip px-5 py-20 sm:py-28"
    >
      <div className="grid items-center gap-14 lg:grid-cols-2">
        <Reveal className="relative mx-auto w-full max-w-md">
          <span
            className="pattern-dots absolute -left-8 -top-8 size-40 text-sun"
            aria-hidden="true"
          />
          <span
            className="pattern-dots absolute -bottom-8 -right-8 size-40 text-primary/50"
            aria-hidden="true"
          />
          <span
            className="absolute -left-10 top-1/3 size-44 rounded-[40%_60%_55%_45%] bg-sun/25"
            aria-hidden="true"
          />
          <div className="relative aspect-4/5 overflow-hidden rounded-t-[2rem] rounded-b-[50%] shadow-2xl">
            <ContentPhoto photo={C.about.photo} />
          </div>
        </Reveal>
        <Reveal delay={120}>
          <SectionHeading
            align="left"
            eyebrow={tr(C.about.eyebrow)}
            title={tr(C.about.title)}
            lead={tr(C.about.body)}
          />
          <ul className="mt-10 grid grid-cols-2 gap-6">
            {C.about.highlights.map((h) => {
              const Icon = ICONS[h.icon];
              return (
                <li key={h.label.en} className="flex items-center gap-3">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
                    <Icon className="size-6" />
                  </span>
                  <span className="text-sm font-bold">{tr(h.label)}</span>
                </li>
              );
            })}
          </ul>
          <Button asChild size="lg" className="mt-10 rounded-full px-7 font-bold">
            <a href="#schools">
              {tr({ en: "Find your school", sw: "Tafuta shule yako" })}
              <ArrowRight />
            </a>
          </Button>
        </Reveal>
      </div>
    </section>
  );
}

function Promise() {
  const { site: C } = useGroupContent();
  const { tr } = useLang();
  const offsets = ["lg:mt-0", "lg:mt-14", "lg:mt-14", "lg:mt-0"];
  return (
    <section className="overflow-hidden bg-secondary">
      <div className="mx-auto max-w-7xl px-5 py-20 sm:py-28">
        <SectionHeading eyebrow={tr(C.promise.eyebrow)} title={tr(C.promise.title)} />
        <div className="mt-14 grid grid-cols-2 gap-6 sm:gap-8 lg:grid-cols-4">
          {C.promise.items.map((item, i) => (
            <Reveal key={item.caption.en} delay={i * 100} className={cn("relative", offsets[i])}>
              <span
                className={cn(
                  "absolute z-10 size-8 rounded-full shadow",
                  i % 2 ? "-right-2 top-10 bg-primary" : "-left-2 bottom-24 bg-sun",
                )}
                aria-hidden="true"
              />
              <div className="aspect-[1/1.9] overflow-hidden rounded-full border-4 border-card shadow-lg">
                <ContentPhoto
                  photo={item.photo}
                  className="transition-transform duration-700 hover:scale-105"
                />
              </div>
              <p className="mt-4 text-center font-display text-lg font-semibold">
                {tr(item.caption)}
              </p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Director() {
  const { site: C } = useGroupContent();
  const { tr } = useLang();
  const d = C.director;
  return (
    <section className="mx-auto max-w-7xl overflow-x-clip px-5 py-20 sm:py-28">
      <div className="grid items-center gap-16 lg:grid-cols-2">
        <Reveal className="relative mx-auto w-full max-w-md">
          <span
            className="pattern-dots absolute -bottom-10 -right-10 size-48 text-primary/50"
            aria-hidden="true"
          />
          <div className="relative aspect-4/5 overflow-hidden rounded-[2rem] shadow-2xl">
            <ContentPhoto photo={d.photo} />
          </div>
          <div className="absolute -left-4 bottom-10 rounded-2xl bg-card px-6 py-4 shadow-xl sm:-left-10">
            <p className="text-xs font-bold uppercase tracking-widest text-primary">
              {tr({ en: "Director", sw: "Mkurugenzi" })}
            </p>
            <p className="mt-1 font-display text-lg font-semibold italic">{tr(d.name)}</p>
          </div>
          <a
            href={`tel:${d.phone}`}
            className="absolute -right-4 top-8 rounded-2xl bg-card px-5 py-4 text-center shadow-xl transition-transform hover:-translate-y-0.5 sm:-right-8"
          >
            <Phone className="mx-auto size-6 text-sun" />
            <span className="mt-2 block text-xs font-bold text-muted-foreground">
              {tr({ en: "Contact", sw: "Mawasiliano" })}
            </span>
            <span className="block text-sm font-bold text-primary">{formatPhone(d.phone)}</span>
          </a>
        </Reveal>
        <Reveal delay={120}>
          <SectionHeading align="left" eyebrow={tr(C.directorHeading.eyebrow)} title={tr(d.name)} />
          <p className="mt-2 font-bold text-primary">{tr(d.role)}</p>
          <div className="mt-8">
            <Quote className="size-10 fill-sun/40 text-sun/40" aria-hidden="true" />
            <p className="mt-3 text-lg leading-8 text-muted-foreground">{tr(d.message)}</p>
          </div>
          <p className="mt-6 font-display text-lg italic">
            {tr(d.signOff)}, <span className="font-semibold">{tr(d.name)}</span>
          </p>
        </Reveal>
      </div>
    </section>
  );
}

function Parents() {
  const { site: C, schools } = useGroupContent();
  const { tr } = useLang();
  return (
    <section id="parents" className="scroll-mt-20 border-y border-border bg-card">
      <div className="mx-auto max-w-7xl px-5 py-20 sm:py-28">
        <SectionHeading
          eyebrow={tr(C.testimonialsHeading.eyebrow)}
          title={tr(C.testimonialsHeading.title)}
        />
        <div className="mt-12">
          <TestimonialSlider
            items={C.testimonials.map((t) => {
              const school = findSchool(schools, t.school);
              return {
                quote: t.quote,
                name: t.name,
                color: school?.color,
                detail: school
                  ? {
                      en: `${school.shortName} · ${school.town}`,
                      sw: `${school.shortName} · ${school.town}`,
                    }
                  : undefined,
              };
            })}
          />
        </div>
      </div>
    </section>
  );
}

function Contact({ external }: { external: boolean }) {
  const { tr } = useLang();
  const { site: C, schools } = useGroupContent();
  return (
    <section id="contact" className="scroll-mt-20 bg-primary text-primary-foreground">
      <div className="relative mx-auto max-w-7xl overflow-hidden px-5 py-20 sm:py-24">
        <span
          className="pattern-dots absolute -right-10 -top-10 size-64 text-primary-foreground/20"
          aria-hidden="true"
        />
        <SectionHeading
          tone="inverse"
          eyebrow={tr(C.contactHeading.eyebrow)}
          title={tr(C.contactHeading.title)}
          {...(C.contactHeading.lead ? { lead: tr(C.contactHeading.lead) } : {})}
        />
        <div className="relative mt-12 grid gap-6 md:grid-cols-2">
          {schools.map((s) => (
            <div
              key={s.slug}
              data-color={s.color}
              className="flex flex-col gap-5 rounded-3xl bg-card p-7 text-card-foreground shadow-xl sm:flex-row sm:items-center"
            >
              <Crest className="size-14 shrink-0" />
              <div className="min-w-0 flex-1">
                <h3 className="text-xl font-semibold">{s.name}</h3>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                  <MapPin className="size-4 text-primary" />
                  {s.town}, {s.region}
                </p>
                <a
                  href={`tel:${s.phone}`}
                  className="mt-1 flex items-center gap-1.5 text-sm font-bold text-primary"
                >
                  <Phone className="size-4" />
                  {formatPhone(s.phone)}
                </a>
              </div>
              <SchoolLink
                school={s}
                page="contact"
                external={external}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground hover:opacity-90"
              >
                {tr({ en: "Contact", sw: "Wasiliana" })}
                <ArrowRight className="size-4" />
              </SchoolLink>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
