import { createFileRoute } from "@tanstack/react-router";

import { PageIntro } from "@/components/site/PageIntro";
import { useLang } from "@/lib/i18n";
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

const VALUES = [
  { en: "Respect for every person", sw: "Heshima kwa kila mtu" },
  { en: "Honesty in word and action", sw: "Uaminifu kwa maneno na matendo" },
  { en: "Hard work and discipline", sw: "Bidii na nidhamu" },
  { en: "Care for one another", sw: "Kujaliana" },
  { en: "Love of learning", sw: "Kupenda kujifunza" },
  { en: "Cleanliness and care for our environment", sw: "Usafi na kutunza mazingira" },
];

function About() {
  const school = useSchool();
  const { tr } = useLang();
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
      <section className="mx-auto grid max-w-6xl gap-8 px-5 py-16 md:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-8">
          <h2 className="text-2xl font-semibold">
            {tr({ en: "Our mission", sw: "Dhamira yetu" })}
          </h2>
          <p className="mt-3 text-muted-foreground">
            {tr({
              en: "To give every child a strong start in learning and in character, in a safe and loving school.",
              sw: "Kumpa kila mtoto mwanzo imara wa kitaaluma na kimaadili, katika shule salama na yenye upendo.",
            })}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-8">
          <h2 className="text-2xl font-semibold">{tr({ en: "Our vision", sw: "Dira yetu" })}</h2>
          <p className="mt-3 text-muted-foreground">
            {tr({
              en: "Confident, capable and kind young people who are ready for secondary school and for life.",
              sw: "Vijana wanaojiamini, wenye uwezo na wema, walio tayari kwa sekondari na kwa maisha.",
            })}
          </p>
        </div>
      </section>
      <section className="border-t border-border bg-secondary">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="text-3xl font-semibold">
            {tr({ en: "The values we teach", sw: "Maadili tunayofundisha" })}
          </h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {VALUES.map((v) => (
              <li
                key={v.en}
                className="rounded-xl border-l-4 border-sun bg-card px-5 py-4 font-semibold shadow-sm"
              >
                {tr(v)}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
