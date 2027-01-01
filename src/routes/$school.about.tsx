import { createFileRoute } from "@tanstack/react-router";

import { Eye, Target, UserRound } from "lucide-react";

import { ContentPhoto } from "@/components/site/ContentPhoto";
import { CountUp } from "@/components/site/CountUp";
import { ICONS } from "@/components/site/icons";
import { PageIntro } from "@/components/site/PageIntro";
import { Reveal } from "@/components/site/Reveal";
import { SectionHeading } from "@/components/site/SectionHeading";
import type { IconKey } from "@/content/school-site";
import { useLang, type Text } from "@/lib/i18n";
import { schoolHead } from "@/lib/schools";
import { useSiteContent } from "@/lib/site-content";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/$school/about")({
  head: ({ params }) =>
    schoolHead(
      params.school,
      "About us",
      "Our story, mission, vision and the values we teach every day.",
    ),
  component: About,
});

/** Staggers the pill photos so the middle two sit lower on wide screens. */
const PILL_OFFSETS = ["lg:mt-0", "lg:mt-14", "lg:mt-14", "lg:mt-0"];

function About() {
  const { tr } = useLang();
  const { school, site, cms, on } = useSiteContent();
  return (
    <>
      <PageIntro
        eyebrow={tr(site.aboutIntro.eyebrow)}
        title={tr(site.aboutIntro.title)}
        lead={tr(site.aboutIntro.lead)}
      />

      {on("about.story") ? (
        <section className="mx-auto grid max-w-7xl items-center gap-14 overflow-x-clip px-5 py-20 lg:grid-cols-2 lg:py-28">
          <Reveal>
            <SectionHeading
              align="left"
              eyebrow={tr(site.story.eyebrow)}
              title={tr(site.story.title)}
            />
            <div className="mt-6 space-y-4 text-muted-foreground">
              {site.welcome.paragraphs.map((p) => (
                <p key={p.en}>{tr(p)}</p>
              ))}
            </div>
            <p className="mt-8 border-l-4 border-sun pl-5 font-display text-lg">
              {site.welcome.name} · <span className="text-primary">{tr(site.welcome.role)}</span>
            </p>
          </Reveal>
          <Reveal delay={120} className="relative mx-auto w-full max-w-md">
            <span
              className="pattern-dots absolute -right-8 -top-8 size-40 text-sun"
              aria-hidden="true"
            />
            <span
              className="pattern-dots absolute -bottom-8 -left-8 size-40 text-primary/50"
              aria-hidden="true"
            />
            <span
              className="absolute -right-10 top-1/3 size-44 rounded-[40%_60%_55%_45%] bg-sun/25"
              aria-hidden="true"
            />
            <img
              src={school.image}
              alt={tr({ en: `${school.name} grounds`, sw: `Mazingira ya ${school.name}` })}
              loading="lazy"
              className="relative aspect-4/5 w-full rounded-t-[2rem] rounded-b-[50%] object-cover shadow-2xl"
            />
          </Reveal>
        </section>
      ) : null}

      {on("about.mission") ? (
        <section className="bg-secondary">
          <div className="mx-auto grid max-w-7xl gap-8 px-5 py-20 md:grid-cols-2">
            {[
              { Icon: Target, ...site.missionVision.mission },
              { Icon: Eye, ...site.missionVision.vision },
            ].map(({ Icon, title, body }, i) => (
              <Reveal
                key={title.en}
                delay={i * 120}
                className="rounded-2xl border-t-4 border-primary bg-card p-9 shadow-sm"
              >
                <span className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
                  <Icon className="size-7" />
                </span>
                <h2 className="mt-5 text-2xl font-semibold">{tr(title)}</h2>
                <p className="mt-3 text-lg text-muted-foreground">{tr(body)}</p>
              </Reveal>
            ))}
          </div>
        </section>
      ) : null}

      {on("about.values") ? (
        <section className="mx-auto max-w-7xl px-5 py-20 lg:py-28">
          <SectionHeading eyebrow={tr(site.values.eyebrow)} title={tr(site.values.title)} />
          <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {site.values.items.map((v, i) => {
              const Icon = ICONS[v.icon];
              return (
                <Reveal
                  as="li"
                  key={i}
                  delay={(i % 3) * 100}
                  className="flex items-center gap-4 rounded-2xl bg-card p-5 font-semibold shadow-sm ring-1 ring-border"
                >
                  <span className="grid size-12 shrink-0 place-items-center rounded-full bg-sun text-sun-foreground">
                    <Icon className="size-5" />
                  </span>
                  {tr(v.text)}
                </Reveal>
              );
            })}
          </ul>
        </section>
      ) : null}

      {on("about.promise") ? (
        <section className="overflow-hidden bg-secondary">
          <div className="mx-auto max-w-7xl px-5 py-20 sm:py-28">
            <SectionHeading eyebrow={tr(site.promise.eyebrow)} title={tr(site.promise.title)} />
            <div className="mt-14 grid grid-cols-2 gap-6 sm:gap-8 lg:grid-cols-4">
              {site.promise.items.map((item, i) => (
                <Reveal
                  key={item.caption.en}
                  delay={i * 100}
                  className={cn("relative", PILL_OFFSETS[i % PILL_OFFSETS.length])}
                >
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
      ) : null}

      {on("about.team") && cms.staff.length > 0 ? (
        <section className="mx-auto max-w-7xl px-5 py-20 lg:py-28">
          <SectionHeading
            eyebrow={tr(site.teamHeading.eyebrow)}
            title={tr(site.teamHeading.title)}
          />
          <ul className="mt-12 flex flex-wrap justify-center gap-8">
            {cms.staff.map((p, i) => (
              <Reveal
                as="li"
                key={p.id}
                delay={(i % 4) * 80}
                className="w-full text-center sm:w-[calc(50%-1rem)] lg:w-[calc(25%-1.5rem)]"
              >
                {p.photo_url ? (
                  <img
                    src={p.photo_url}
                    alt={p.name}
                    loading="lazy"
                    className="mx-auto size-40 rounded-full border-4 border-card object-cover shadow-md"
                  />
                ) : (
                  <span
                    className="mx-auto flex size-40 items-center justify-center rounded-full bg-secondary text-primary"
                    aria-hidden="true"
                  >
                    <UserRound className="size-16" />
                  </span>
                )}
                <p className="mt-4 font-display text-lg font-semibold">{p.name}</p>
                <p className="text-sm font-semibold text-primary">
                  {tr({ en: p.role_en, sw: p.role_sw })}
                </p>
                {p.bio_en ? (
                  <p className="mt-2 text-sm text-muted-foreground">
                    {tr({ en: p.bio_en, sw: p.bio_sw || p.bio_en })}
                  </p>
                ) : null}
              </Reveal>
            ))}
          </ul>
        </section>
      ) : null}

      {on("about.stats") ? (
        <section className="bg-primary text-primary-foreground">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-y-10 px-5 py-14 lg:grid-cols-4">
            {site.stats.map((s) => (
              <div key={s.label.en} className="text-center">
                <span className="block font-display text-5xl font-semibold text-sun">
                  <CountUp value={s.value} suffix={s.suffix} />
                </span>
                <span className="mt-2 block text-sm font-bold uppercase tracking-widest opacity-90">
                  {tr(s.label)}
                </span>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}
