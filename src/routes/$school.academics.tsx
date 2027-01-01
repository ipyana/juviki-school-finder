import { createFileRoute } from "@tanstack/react-router";

import { CircleCheck } from "lucide-react";

import { ICONS } from "@/components/site/icons";
import { PageIntro } from "@/components/site/PageIntro";
import { Reveal } from "@/components/site/Reveal";
import { SectionHeading } from "@/components/site/SectionHeading";
import type { IconKey } from "@/content/school-site";
import { useLang, type Text } from "@/lib/i18n";
import { schoolHead } from "@/lib/schools";
import { useSiteContent } from "@/lib/site-content";

export const Route = createFileRoute("/$school/academics")({
  head: ({ params }) =>
    schoolHead(
      params.school,
      "Academics",
      "What children learn in pre-primary and in Standard I to VII, and life beyond the classroom.",
    ),
  component: Academics,
});

const STAGES: { title: Text; classes: Text; items: Text[] }[] = [
  {
    title: { en: "Pre-primary", sw: "Elimu ya awali" },
    classes: {
      en: "Baby Class · Middle Class · Pre-Unit",
      sw: "Baby Class · Middle Class · Pre-Unit",
    },
    items: [
      { en: "Sounds, letters and first words", sw: "Sauti, herufi na maneno ya kwanza" },
      { en: "Counting and early number work", sw: "Kuhesabu na namba za awali" },
      { en: "Songs, stories and drawing", sw: "Nyimbo, hadithi na kuchora" },
      { en: "Play, sharing and good habits", sw: "Michezo, kushirikiana na tabia njema" },
    ],
  },
  {
    title: { en: "Primary", sw: "Elimu ya msingi" },
    classes: { en: "Standard I to VII", sw: "Darasa la Kwanza hadi la Saba" },
    items: [
      { en: "Kiswahili and English", sw: "Kiswahili na Kiingereza" },
      { en: "Mathematics", sw: "Hisabati" },
      { en: "Science and Technology", sw: "Sayansi na Teknolojia" },
      { en: "Social Studies", sw: "Maarifa ya Jamii" },
      { en: "Civic and Moral Education", sw: "Uraia na Maadili" },
      { en: "Arts and Sports", sw: "Sanaa na Michezo" },
    ],
  },
];

const BEYOND: { icon: IconKey; text: Text }[] = [
  { icon: "trophy", text: { en: "Sports and games", sw: "Michezo" } },
  { icon: "music", text: { en: "Music and choir", sw: "Muziki na kwaya" } },
  { icon: "flask", text: { en: "Subject clubs", sw: "Klabu za masomo" } },
  {
    icon: "sprout",
    text: {
      en: "School garden and environment care",
      sw: "Bustani ya shule na utunzaji wa mazingira",
    },
  },
];

const SCHOOL_DAY: { time: string; text: Text }[] = [
  {
    time: "7:30",
    text: { en: "Arrival and morning assembly", sw: "Kuwasili na mkusanyiko wa asubuhi" },
  },
  { time: "8:00", text: { en: "Morning lessons", sw: "Masomo ya asubuhi" } },
  { time: "10:20", text: { en: "Break and porridge", sw: "Mapumziko na uji" } },
  { time: "10:50", text: { en: "Lessons and reading time", sw: "Masomo na muda wa kusoma" } },
  { time: "12:40", text: { en: "Lunch", sw: "Chakula cha mchana" } },
  { time: "1:30", text: { en: "Afternoon lessons and clubs", sw: "Masomo ya mchana na klabu" } },
  { time: "3:30", text: { en: "Sports, then home time", sw: "Michezo, kisha kurudi nyumbani" } },
];

function Academics() {
  const { tr } = useLang();
  const { site, on } = useSiteContent();
  const images = site.programmes.map((p) => p.image);
  return (
    <>
      <PageIntro
        eyebrow={tr({ en: "Academics", sw: "Taaluma" })}
        title={tr({
          en: "From first letters to Standard VII",
          sw: "Kuanzia herufi za kwanza hadi Darasa la Saba",
        })}
        lead={tr({
          en: "We follow the Tanzanian national curriculum and add plenty of reading, practice and personal attention.",
          sw: "Tunafuata mtaala wa taifa wa Tanzania na kuongeza usomaji mwingi, mazoezi na uangalizi wa karibu.",
        })}
      />
      {on("academics.curriculum") ? (
        <section className="mx-auto max-w-7xl px-5 py-20 lg:py-28">
          <SectionHeading
            eyebrow={tr({ en: "Curriculum", sw: "Mtaala" })}
            title={tr({ en: "What children learn", sw: "Watoto wanachojifunza" })}
          />
          <div className="mt-14 grid gap-8 md:grid-cols-2">
            {STAGES.map((s, i) => (
              <Reveal
                key={s.title.en}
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
                    {s.items.map((item) => (
                      <li key={item.en} className="flex items-start gap-3">
                        <CircleCheck className="mt-0.5 size-5 shrink-0 text-primary" />
                        <span>{tr(item)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      ) : null}

      {on("academics.routine") ? (
        <section className="bg-secondary">
          <div className="mx-auto grid max-w-7xl gap-14 px-5 py-20 lg:grid-cols-2 lg:py-28">
            <div>
              <SectionHeading
                align="left"
                eyebrow={tr({ en: "Daily routine", sw: "Ratiba ya kila siku" })}
                title={tr({ en: "A typical school day", sw: "Siku ya kawaida shuleni" })}
              />
              <ol className="relative mt-10 space-y-6 border-l-2 border-primary/25 pl-8">
                {SCHOOL_DAY.map((d, i) => (
                  <Reveal as="li" key={d.time} delay={i * 60} className="relative">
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
            <div>
              <SectionHeading
                align="left"
                eyebrow={tr({ en: "Co-curricular", sw: "Shughuli za ziada" })}
                title={tr({ en: "Beyond the classroom", sw: "Nje ya darasa" })}
              />
              <ul className="mt-10 grid gap-5 sm:grid-cols-2">
                {BEYOND.map((b, i) => {
                  const Icon = ICONS[b.icon];
                  return (
                    <Reveal
                      as="li"
                      key={b.text.en}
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
