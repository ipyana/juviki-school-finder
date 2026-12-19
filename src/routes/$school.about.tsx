import { createFileRoute } from "@tanstack/react-router";

import { Eye, Target } from "lucide-react";

import { CountUp } from "@/components/site/CountUp";
import { ICONS } from "@/components/site/icons";
import { PageIntro } from "@/components/site/PageIntro";
import { Reveal } from "@/components/site/Reveal";
import { SectionHeading } from "@/components/site/SectionHeading";
import { getSchoolSiteContent, type IconKey } from "@/content/school-site";
import { useLang, type Text } from "@/lib/i18n";
import { schoolHead, useSchool } from "@/lib/schools";

export const Route = createFileRoute("/$school/about")({
  head: ({ params }) =>
    schoolHead(
      params.school,
      "About us",
      "Our story, mission, vision and the values we teach every day.",
    ),
  component: About,
});

const VALUES: { icon: IconKey; text: Text }[] = [
  { icon: "users", text: { en: "Respect for every person", sw: "Heshima kwa kila mtu" } },
  {
    icon: "shield",
    text: { en: "Honesty in word and action", sw: "Uaminifu kwa maneno na matendo" },
  },
  { icon: "trophy", text: { en: "Hard work and discipline", sw: "Bidii na nidhamu" } },
  { icon: "heart", text: { en: "Care for one another", sw: "Kujaliana" } },
  { icon: "book", text: { en: "Love of learning", sw: "Kupenda kujifunza" } },
  {
    icon: "sprout",
    text: { en: "Cleanliness and care for our environment", sw: "Usafi na kutunza mazingira" },
  },
];

function About() {
  const school = useSchool();
  const { tr } = useLang();
  const site = getSchoolSiteContent(school);
  return (
    <>
      <PageIntro
        eyebrow={tr({ en: "About us", sw: "Kuhusu sisi" })}
        title={tr({
          en: `A school where ${school.town} children thrive`,
          sw: `Shule ambapo watoto wa ${school.town} hustawi`,
        })}
        lead={tr({
          en: `${school.name} is part of JUVIKI Schools, a family of two pre-primary and primary schools in Mbeya and Makambako.`,
          sw: `${school.name} ni sehemu ya JUVIKI Schools, familia ya shule mbili za awali na msingi zilizopo Mbeya na Makambako.`,
        })}
      />

      <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-20 lg:grid-cols-2 lg:py-28">
        <Reveal>
          <SectionHeading
            align="left"
            eyebrow={tr({ en: "Our story", sw: "Historia yetu" })}
            title={tr({ en: "Growing with our community", sw: "Tunakua pamoja na jamii yetu" })}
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
        <Reveal delay={120} className="relative">
          <div
            className="absolute -right-4 -top-4 size-full rounded-2xl bg-sun"
            aria-hidden="true"
          />
          <img
            src={school.image}
            alt={tr({ en: `${school.name} grounds`, sw: `Mazingira ya ${school.name}` })}
            loading="lazy"
            className="relative aspect-4/3 w-full rounded-2xl object-cover shadow-lg"
          />
        </Reveal>
      </section>

      <section className="bg-secondary">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-20 md:grid-cols-2">
          {[
            {
              Icon: Target,
              title: { en: "Our mission", sw: "Dhamira yetu" },
              body: {
                en: "To give every child a strong start in learning and in character, in a safe and loving school.",
                sw: "Kumpa kila mtoto mwanzo imara wa kitaaluma na kimaadili, katika shule salama na yenye upendo.",
              },
            },
            {
              Icon: Eye,
              title: { en: "Our vision", sw: "Dira yetu" },
              body: {
                en: "Confident, capable and kind young people who are ready for secondary school and for life.",
                sw: "Vijana wanaojiamini, wenye uwezo na wema, walio tayari kwa sekondari na kwa maisha.",
              },
            },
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

      <section className="mx-auto max-w-7xl px-5 py-20 lg:py-28">
        <SectionHeading
          eyebrow={tr({ en: "Our values", sw: "Maadili yetu" })}
          title={tr({ en: "The values we teach", sw: "Maadili tunayofundisha" })}
        />
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {VALUES.map((v, i) => {
            const Icon = ICONS[v.icon];
            return (
              <Reveal
                as="li"
                key={v.text.en}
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
    </>
  );
}
