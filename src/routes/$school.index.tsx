import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BookOpenCheck,
  CalendarDays,
  Clock,
  FileText,
  GraduationCap,
  MapPin,
  Phone,
  Quote,
  School as SchoolIcon,
} from "lucide-react";

import { ContentPhoto } from "@/components/site/ContentPhoto";
import { CountUp } from "@/components/site/CountUp";
import { HeroSlider } from "@/components/site/HeroSlider";
import { ICONS } from "@/components/site/icons";
import { Reveal } from "@/components/site/Reveal";
import { SectionHeading } from "@/components/site/SectionHeading";
import { TestimonialSlider } from "@/components/site/TestimonialSlider";
import { Button } from "@/components/ui/button";
import type { GalleryPhoto, NewsItem } from "@/content/school-site";
import { useLang, type Lang } from "@/lib/i18n";
import { publicSchoolContentQuery } from "@/lib/public-content";
import { formatPhone, getSchool, schoolHead } from "@/lib/schools";
import { useSiteContent } from "@/lib/site-content";

export const Route = createFileRoute("/$school/")({
  head: ({ params }) =>
    schoolHead(
      params.school,
      "Welcome",
      "Pre-primary and primary school: information, admissions and online applications.",
    ),
  loader: ({ context, params }) => {
    const school = getSchool(params.school);
    if (!school) return null;
    return context.queryClient.ensureQueryData(publicSchoolContentQuery(school.slug));
  },
  component: SchoolHome,
});

function formatDate(iso: string, lang: Lang, opts: Intl.DateTimeFormatOptions) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString(lang === "sw" ? "sw-TZ" : "en-GB", opts);
}

function SchoolHome() {
  const { tr, lang } = useLang();
  const { school, site, cms, on } = useSiteContent();

  // Published CMS news and photos win; the built-in content fills the page until there are some.
  const news: (NewsItem & { id: string })[] =
    cms.news.length > 0
      ? cms.news.slice(0, 3).map((n) => ({
          id: n.id,
          date: n.published_on,
          title: { en: n.title_en, sw: n.title_sw },
          body: { en: n.body_en, sw: n.body_sw },
          image: "",
        }))
      : site.sampleNews.map((n, i) => ({ ...n, id: `sample-${i}` }));
  const gallery: (GalleryPhoto & { id: string })[] =
    cms.photos.length > 0
      ? cms.photos.slice(0, 5).map((p) => ({
          id: p.id,
          image: p.url,
          caption: { en: p.caption_en, sw: p.caption_sw },
        }))
      : site.gallery.slice(0, 5).map((g, i) => ({ ...g, id: `sample-${i}` }));

  const quickLinks = [
    {
      to: "/$school/admissions" as const,
      Icon: SchoolIcon,
      title: { en: "Admissions", sw: "Udahili" },
      body: {
        en: "How to join, steps and requirements.",
        sw: "Jinsi ya kujiunga, hatua na mahitaji.",
      },
    },
    {
      to: "/$school/academics" as const,
      Icon: BookOpenCheck,
      title: { en: "Academics", sw: "Taaluma" },
      body: { en: "What children learn at each stage.", sw: "Watoto wanachojifunza kila hatua." },
    },
    {
      to: "/$school/apply" as const,
      Icon: FileText,
      title: { en: "Apply online", sw: "Omba mtandaoni" },
      body: { en: "Send an application in minutes.", sw: "Tuma maombi kwa dakika chache." },
    },
    {
      to: "/$school/contact" as const,
      Icon: MapPin,
      title: { en: "Visit us", sw: "Tutembelee" },
      body: { en: "Find us and book a school visit.", sw: "Tupate na upange kutembelea shule." },
    },
  ];

  return (
    <>
      {on("home.hero") ? <HeroSlider slides={site.heroSlides} school={school.slug} /> : null}

      {/* Quick links overlapping the hero */}
      {on("home.quick_links") ? (
        <>
          <section className="relative z-10 mx-auto -mt-16 max-w-7xl px-5">
            <div className="grid overflow-hidden rounded-2xl bg-card shadow-xl ring-1 ring-border sm:grid-cols-2 lg:grid-cols-4">
              {quickLinks.map(({ to, Icon, title, body }) => (
                <Link
                  key={to}
                  to={to}
                  params={{ school: school.slug }}
                  className="group flex gap-4 border-border p-6 transition-colors hover:bg-primary hover:text-primary-foreground [&:not(:last-child)]:border-b sm:[&:nth-child(odd)]:border-r lg:border-b-0 lg:[&:not(:last-child)]:border-r"
                >
                  <span className="grid size-12 shrink-0 place-items-center rounded-full bg-primary/10 text-primary transition-colors group-hover:bg-sun group-hover:text-sun-foreground">
                    <Icon className="size-6" />
                  </span>
                  <span>
                    <span className="block font-display text-lg font-semibold">{tr(title)}</span>
                    <span className="mt-1 block text-sm text-muted-foreground group-hover:text-primary-foreground/85">
                      {tr(body)}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </>
      ) : null}

      {/* Welcome from the head teacher, styled like the director's card on the main page */}
      {on("home.welcome") ? (
        <>
          <section className="mx-auto max-w-7xl overflow-x-clip px-5 py-20 lg:py-28">
            <div className="grid items-center gap-16 lg:grid-cols-2">
              <Reveal className="relative mx-auto w-full max-w-md">
                <span
                  className="pattern-dots absolute -left-8 -top-8 size-40 text-sun"
                  aria-hidden="true"
                />
                <span
                  className="pattern-dots absolute -bottom-10 -right-10 size-48 text-primary/50"
                  aria-hidden="true"
                />
                <div className="relative aspect-4/5 overflow-hidden rounded-t-[2rem] rounded-b-[50%] shadow-2xl">
                  <ContentPhoto photo={site.welcome.photo} />
                </div>
                <div className="absolute -left-4 bottom-16 rounded-2xl bg-card px-6 py-4 shadow-xl sm:-left-10">
                  <p className="text-xs font-bold uppercase tracking-widest text-primary">
                    {tr(site.welcome.role)}
                  </p>
                  <p className="mt-1 font-display text-lg font-semibold italic">
                    {site.welcome.name}
                  </p>
                </div>
                <a
                  href={`tel:${school.phone}`}
                  className="absolute -right-4 top-8 rounded-2xl bg-card px-5 py-4 text-center shadow-xl transition-transform hover:-translate-y-0.5 sm:-right-8"
                >
                  <Phone className="mx-auto size-6 text-sun" />
                  <span className="mt-2 block text-xs font-bold text-muted-foreground">
                    {tr({ en: "Contact", sw: "Mawasiliano" })}
                  </span>
                  <span className="block text-sm font-bold text-primary">
                    {formatPhone(school.phone)}
                  </span>
                </a>
                <div className="absolute -bottom-6 right-6 rounded-2xl bg-primary px-6 py-4 text-primary-foreground shadow-lg">
                  <span className="block font-display text-4xl font-semibold leading-none">
                    <CountUp value={site.stats[2]?.value ?? 0} />+
                  </span>
                  <span className="mt-1 block text-xs font-bold uppercase tracking-widest opacity-85">
                    {tr({ en: "Years of excellence", sw: "Miaka ya ubora" })}
                  </span>
                </div>
              </Reveal>
              <Reveal delay={120}>
                <SectionHeading
                  align="left"
                  eyebrow={tr({ en: "Welcome message", sw: "Neno la ukaribisho" })}
                  title={tr({ en: `Welcome to ${school.name}`, sw: `Karibu ${school.name}` })}
                />
                <Quote className="mt-8 size-10 fill-sun/40 text-sun/40" aria-hidden="true" />
                <div className="mt-3 space-y-4 text-lg leading-8 text-muted-foreground">
                  {site.welcome.paragraphs.map((p) => (
                    <p key={p.en}>{tr(p)}</p>
                  ))}
                </div>
                <div className="mt-8 flex flex-wrap items-center justify-between gap-6 border-t border-border pt-6">
                  <p className="font-display text-lg italic">
                    {tr(site.welcome.signOff)},{" "}
                    <span className="font-semibold">{site.welcome.name}</span>
                  </p>
                  <Button asChild variant="outline" className="rounded-full">
                    <Link to="/$school/about" params={{ school: school.slug }}>
                      {tr({ en: "Read more about us", sw: "Soma zaidi kuhusu sisi" })}
                      <ArrowRight />
                    </Link>
                  </Button>
                </div>
              </Reveal>
            </div>
          </section>
        </>
      ) : null}

      {/* Stats band */}
      {on("home.stats") ? (
        <>
          <section className="relative overflow-hidden bg-primary text-primary-foreground">
            <div className="pattern-dots absolute inset-0 opacity-15" aria-hidden="true" />
            <div className="relative mx-auto grid max-w-7xl grid-cols-2 gap-y-10 px-5 py-14 lg:grid-cols-4">
              {site.stats.map((s, i) => (
                <Reveal
                  key={s.label.en}
                  delay={i * 100}
                  className="text-center lg:[&:not(:last-child)]:border-r lg:[&:not(:last-child)]:border-primary-foreground/20"
                >
                  <span className="block font-display text-5xl font-semibold text-sun">
                    <CountUp value={s.value} suffix={s.suffix} />
                  </span>
                  <span className="mt-2 block text-sm font-bold uppercase tracking-widest opacity-90">
                    {tr(s.label)}
                  </span>
                </Reveal>
              ))}
            </div>
          </section>
        </>
      ) : null}

      {/* Programmes */}
      {on("home.programmes") ? (
        <>
          <section className="mx-auto max-w-7xl px-5 py-20 lg:py-28">
            <SectionHeading
              eyebrow={tr({ en: "Our programmes", sw: "Programu zetu" })}
              title={tr({ en: "Learning at every stage", sw: "Kujifunza katika kila hatua" })}
              lead={tr({
                en: "From the first day of Baby Class to the Standard VII exams, every stage builds on the last.",
                sw: "Kuanzia siku ya kwanza ya Baby Class hadi mitihani ya Darasa la Saba, kila hatua hujenga juu ya iliyotangulia.",
              })}
            />
            <div className="mt-14 grid gap-8 md:grid-cols-3">
              {site.programmes.map((p, i) => (
                <Reveal
                  key={p.title.en}
                  delay={i * 120}
                  as="article"
                  className="group overflow-hidden rounded-[2rem] bg-card p-3 shadow-sm ring-1 ring-border transition-all hover:-translate-y-1 hover:shadow-xl"
                >
                  <div className="relative overflow-hidden rounded-t-[1.5rem] rounded-b-[40%]">
                    <img
                      src={p.image}
                      alt=""
                      loading="lazy"
                      className="aspect-16/10 w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <span className="absolute left-4 top-4 rounded-full bg-sun px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-sun-foreground shadow">
                      {tr(p.ages)}
                    </span>
                  </div>
                  <div className="px-4 pb-4 pt-6 text-center">
                    <h3 className="text-2xl font-semibold">{tr(p.title)}</h3>
                    <p className="mt-3 text-muted-foreground">{tr(p.body)}</p>
                    <Link
                      to="/$school/academics"
                      params={{ school: school.slug }}
                      className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-primary"
                    >
                      {tr({ en: "Learn more", sw: "Soma zaidi" })}
                      <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                    </Link>
                  </div>
                </Reveal>
              ))}
            </div>
          </section>
        </>
      ) : null}

      {/* Why choose us */}
      {on("home.features") ? (
        <>
          <section className="bg-secondary">
            <div className="mx-auto max-w-7xl px-5 py-20 lg:py-28">
              <SectionHeading
                eyebrow={tr({ en: "Why choose us", sw: "Kwa nini sisi" })}
                title={tr({
                  en: `Why families choose ${school.shortName}`,
                  sw: `Kwa nini familia huchagua ${school.shortName}`,
                })}
              />
              <div className="mt-14 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                {site.features.map((f, i) => {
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
            </div>
          </section>
        </>
      ) : null}

      {/* News and events */}
      {on("home.news_events") ? (
        <>
          <section className="mx-auto max-w-7xl px-5 py-20 lg:py-28">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <SectionHeading
                align="left"
                eyebrow={tr({ en: "News & events", sw: "Habari na matukio" })}
                title={tr({ en: "What's happening at school", sw: "Yanayoendelea shuleni" })}
              />
            </div>
            <div className="mt-12 grid gap-10 lg:grid-cols-[2fr_1fr]">
              <div className="grid gap-6 sm:grid-cols-2">
                {news.slice(0, 3).map((n, i) => (
                  <Reveal
                    key={n.id}
                    delay={i * 100}
                    as="article"
                    className={
                      i === 0
                        ? "group overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-border sm:col-span-2 sm:grid sm:grid-cols-2"
                        : "group overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-border"
                    }
                  >
                    {n.image ? (
                      <div className="overflow-hidden">
                        <img
                          src={n.image}
                          alt=""
                          loading="lazy"
                          className="aspect-16/10 size-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      </div>
                    ) : null}
                    <div className="p-6">
                      <time
                        dateTime={n.date}
                        className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary"
                      >
                        <CalendarDays className="size-3.5" />
                        {formatDate(n.date, lang, {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </time>
                      <h3 className="mt-3 text-xl font-semibold leading-snug">{tr(n.title)}</h3>
                      <p className="mt-3 line-clamp-4 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                        {tr(n.body)}
                      </p>
                    </div>
                  </Reveal>
                ))}
              </div>

              <Reveal delay={150} className="rounded-2xl bg-foreground p-7 text-background">
                <h3 className="flex items-center gap-2 text-2xl font-semibold">
                  <CalendarDays className="size-6 text-sun" />
                  {tr({ en: "Upcoming events", sw: "Matukio yajayo" })}
                </h3>
                <ul className="mt-6 divide-y divide-background/15">
                  {site.events.map((e) => (
                    <li key={e.date + e.title.en} className="flex gap-4 py-5">
                      <span className="flex w-16 shrink-0 flex-col items-center rounded-xl bg-sun py-2 text-sun-foreground">
                        <span className="font-display text-2xl font-semibold leading-none">
                          {formatDate(e.date, "en", { day: "numeric" })}
                        </span>
                        <span className="mt-1 text-[0.65rem] font-bold uppercase tracking-wider">
                          {formatDate(e.date, lang, { month: "short" })}
                        </span>
                      </span>
                      <span>
                        <span className="block font-bold leading-snug">{tr(e.title)}</span>
                        <span className="mt-1.5 flex items-center gap-1.5 text-xs opacity-75">
                          <Clock className="size-3.5" /> {tr(e.time)}
                        </span>
                        <span className="mt-1 flex items-center gap-1.5 text-xs opacity-75">
                          <MapPin className="size-3.5" /> {tr(e.place)}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </Reveal>
            </div>
          </section>
        </>
      ) : null}

      {/* Gallery */}
      {on("home.gallery") ? (
        <>
          <section className="bg-secondary">
            <div className="mx-auto max-w-7xl px-5 py-20 lg:py-28">
              <SectionHeading
                eyebrow={tr({ en: "Gallery", sw: "Picha" })}
                title={tr({ en: "Life at our school", sw: "Maisha shuleni kwetu" })}
              />
              <div className="mt-12 grid auto-rows-[180px] grid-cols-2 gap-4 md:auto-rows-[220px] md:grid-cols-4">
                {gallery.map((g, i) => (
                  <Reveal
                    key={g.id}
                    delay={(i % 4) * 80}
                    as="figure"
                    className={
                      "group relative overflow-hidden rounded-2xl " +
                      (i === 0 ? "col-span-2 row-span-2" : "")
                    }
                  >
                    <img
                      src={g.image}
                      alt={
                        tr(g.caption) ||
                        tr({
                          en: `${school.shortName} school photo`,
                          sw: `Picha ya shule ya ${school.shortName}`,
                        })
                      }
                      loading="lazy"
                      className="size-full object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                    {tr(g.caption) ? (
                      <figcaption className="absolute inset-x-0 bottom-0 translate-y-2 bg-gradient-to-t from-black/75 to-transparent p-4 pt-10 text-sm font-semibold text-white opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:opacity-100">
                        {tr(g.caption)}
                      </figcaption>
                    ) : null}
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        </>
      ) : null}

      {/* Testimonials: the rotating slider from the main page */}
      {on("home.testimonials") ? (
        <>
          <section className="border-y border-border bg-card">
            <div className="mx-auto max-w-7xl px-5 py-20 lg:py-28">
              <SectionHeading
                eyebrow={tr({ en: "Testimonials", sw: "Shuhuda" })}
                title={tr({ en: "What parents say", sw: "Wazazi wanasema nini" })}
              />
              <div className="mt-12">
                <TestimonialSlider
                  items={site.testimonials.map((t) => ({
                    quote: t.quote,
                    name: { en: t.name, sw: t.name },
                    detail: t.relation,
                  }))}
                />
              </div>
            </div>
          </section>
        </>
      ) : null}

      {/* Admissions call to action */}
      {on("home.cta") ? (
        <>
          <section className="relative isolate overflow-hidden bg-foreground text-white">
            <img
              src={site.bannerImage}
              alt=""
              aria-hidden="true"
              loading="lazy"
              className="absolute inset-0 -z-20 size-full object-cover"
            />
            <div className="absolute inset-0 -z-10 bg-primary/85" aria-hidden="true" />
            <div className="mx-auto flex max-w-7xl flex-col items-start gap-8 px-5 py-20 md:flex-row md:items-center md:justify-between">
              <Reveal className="max-w-2xl">
                <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-sun">
                  <GraduationCap className="size-4" />
                  {tr({ en: "Admissions 2027", sw: "Udahili 2027" })}
                </p>
                <h2 className="mt-3 text-3xl font-semibold leading-tight sm:text-5xl">
                  {tr({
                    en: "Places are open for the new school year",
                    sw: "Nafasi ziko wazi kwa mwaka mpya wa masomo",
                  })}
                </h2>
                <p className="mt-4 text-lg opacity-90">
                  {tr({
                    en: "Apply online in a few minutes. We will call you back.",
                    sw: "Omba mtandaoni kwa dakika chache. Tutakupigia.",
                  })}
                </p>
              </Reveal>
              <div className="flex shrink-0 flex-wrap gap-3">
                <Button
                  asChild
                  size="lg"
                  className="h-12 rounded-full bg-sun px-7 text-sun-foreground hover:bg-sun/90"
                >
                  <Link to="/$school/apply" params={{ school: school.slug }}>
                    {tr({ en: "Start an application", sw: "Anza maombi" })}
                    <ArrowRight />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-12 rounded-full border-white/70 bg-transparent px-7 text-white hover:bg-white hover:text-foreground"
                >
                  <Link to="/$school/contact" params={{ school: school.slug }}>
                    {tr({ en: "Book a visit", sw: "Panga kutembelea" })}
                  </Link>
                </Button>
              </div>
            </div>
          </section>
        </>
      ) : null}
    </>
  );
}
