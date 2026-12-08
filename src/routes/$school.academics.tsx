import { createFileRoute } from "@tanstack/react-router";

import { PageIntro } from "@/components/site/PageIntro";
import { useLang, type Text } from "@/lib/i18n";
import { schoolHead } from "@/lib/schools";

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

const BEYOND: Text[] = [
  { en: "Sports and games", sw: "Michezo" },
  { en: "Music and choir", sw: "Muziki na kwaya" },
  { en: "Subject clubs", sw: "Klabu za masomo" },
  { en: "School garden and environment care", sw: "Bustani ya shule na utunzaji wa mazingira" },
];

function Academics() {
  const { tr } = useLang();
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
      <section className="mx-auto grid max-w-6xl gap-8 px-5 py-16 md:grid-cols-2">
        {STAGES.map((s) => (
          <div key={s.title.en} className="rounded-2xl border border-border bg-card p-8">
            <p className="text-sm font-bold uppercase tracking-widest text-primary">
              {tr(s.classes)}
            </p>
            <h2 className="mt-2 text-3xl font-semibold">{tr(s.title)}</h2>
            <ul className="mt-6 space-y-3">
              {s.items.map((i) => (
                <li key={i.en} className="flex items-start gap-3">
                  <span className="mt-2 size-2 shrink-0 rounded-full bg-sun" aria-hidden="true" />
                  <span>{tr(i)}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
      <section className="border-t border-border bg-secondary">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="text-3xl font-semibold">
            {tr({ en: "Beyond the classroom", sw: "Nje ya darasa" })}
          </h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {BEYOND.map((b) => (
              <li
                key={b.en}
                className="rounded-xl bg-card px-5 py-6 text-center font-semibold shadow-sm"
              >
                {tr(b)}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
