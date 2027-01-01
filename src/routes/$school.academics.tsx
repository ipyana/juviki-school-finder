import { createFileRoute } from "@tanstack/react-router";

import { CircleCheck } from "lucide-react";

import { ICONS } from "@/components/site/icons";
import { PageIntro } from "@/components/site/PageIntro";
import { Reveal } from "@/components/site/Reveal";
import { SectionHeading } from "@/components/site/SectionHeading";
import type { IconKey } from "@/content/school-site";
import { useLang, type Text } from "@/lib/i18n";
import { schoolHead } from "@/lib/schools";
import { schoolPageLoader, useSiteContent } from "@/lib/site-content";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/$school/academics")({
  loader: schoolPageLoader("academics"),
  head: ({ loaderData }) => schoolHead(loaderData),
  component: Academics,
});

function Academics() {
  const { tr } = useLang();
  const { site, on } = useSiteContent();
  // A new school has neither until its staff fill them in.
  const hasDay = site.routine.day.length > 0;
  const hasBeyond = site.beyond.items.length > 0;
  const images = site.programmes.map((p) => p.image);
  return (
    <>
      <PageIntro
        eyebrow={tr(site.academicsIntro.eyebrow)}
        title={tr(site.academicsIntro.title)}
        lead={tr(site.academicsIntro.lead)}
      />
      {on("academics.curriculum") ? (
        <section className="mx-auto max-w-7xl px-5 py-20 lg:py-28">
          <SectionHeading eyebrow={tr(site.curriculum.eyebrow)} title={tr(site.curriculum.title)} />
          <div className="mt-14 grid gap-8 md:grid-cols-2">
            {site.curriculum.stages.map((s, i) => (
              <Reveal
                key={i}
                delay={i * 120}
                as="article"
                className="overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-border"
              >
                <img
                  src={images[i === 0 ? 0 : 2]}
                  alt=""
                  loading="lazy"
                  className="aspect-16/8 w-full object-cover"
                />
                <div className="p-8">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
                    {tr(s.classes)}
                  </p>
                  <h2 className="mt-2 text-3xl font-semibold">{tr(s.title)}</h2>
                  <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                    {s.items.map((item, j) => (
                      <li key={j} className="flex items-start gap-3">
                        <CircleCheck className="mt-0.5 size-5 shrink-0 text-primary" />
                        <span>{tr(item.text)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      ) : null}

      {on("academics.routine") && (hasDay || hasBeyond) ? (
        <section className="bg-secondary">
          <div
            className={cn(
              "mx-auto grid max-w-7xl gap-14 px-5 py-20 lg:py-28",
              hasDay && hasBeyond && "lg:grid-cols-2",
            )}
          >
            <div className={hasDay ? "" : "hidden"}>
              <SectionHeading
                align="left"
                eyebrow={tr(site.routine.eyebrow)}
                title={tr(site.routine.title)}
              />
              <ol className="relative mt-10 space-y-6 border-l-2 border-primary/25 pl-8">
                {site.routine.day.map((d, i) => (
                  <Reveal as="li" key={i} delay={i * 60} className="relative">
                    <span
                      className="absolute -left-[41px] top-1 size-4 rounded-full border-4 border-secondary bg-primary"
                      aria-hidden="true"
                    />
                    <span className="font-display text-xl font-semibold text-primary">
                      {d.time}
                    </span>
                    <span className="block text-muted-foreground">{tr(d.text)}</span>
                  </Reveal>
                ))}
              </ol>
            </div>
            <div className={hasBeyond ? "" : "hidden"}>
              <SectionHeading
                align="left"
                eyebrow={tr(site.beyond.eyebrow)}
                title={tr(site.beyond.title)}
              />
              <ul className="mt-10 grid gap-5 sm:grid-cols-2">
                {site.beyond.items.map((b, i) => {
                  const Icon = ICONS[b.icon];
                  return (
                    <Reveal
                      as="li"
                      key={i}
                      delay={i * 100}
                      className="rounded-2xl bg-card p-6 font-semibold shadow-sm transition-transform hover:-translate-y-1"
                    >
                      <span className="grid size-12 place-items-center rounded-xl bg-primary text-primary-foreground">
                        <Icon className="size-6" />
                      </span>
                      <span className="mt-4 block text-lg">{tr(b.text)}</span>
                    </Reveal>
                  );
                })}
              </ul>
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
