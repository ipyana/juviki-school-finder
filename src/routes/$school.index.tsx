import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Baby, GraduationCap, MapPin } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";
import { schoolHead, useSchool } from "@/lib/schools";

export const Route = createFileRoute("/$school/")({
  head: ({ params }) =>
    schoolHead(
      params.school,
      "Welcome",
      "Pre-primary and primary school: information, admissions and online applications.",
    ),
  component: SchoolHome,
});

const REASONS = [
  {
    title: { en: "Small steps, solid progress", sw: "Hatua ndogo, maendeleo imara" },
    body: {
      en: "We build reading, writing and number skills carefully so no child is left behind.",
      sw: "Tunajenga stadi za kusoma, kuandika na kuhesabu kwa makini ili mtoto yeyote asiachwe nyuma.",
    },
  },
  {
    title: { en: "Parents as partners", sw: "Wazazi ni washirika" },
    body: {
      en: "You hear from us often, and our door is open whenever you want to talk.",
      sw: "Tunawasiliana nanyi mara kwa mara, na mlango wetu uko wazi kila mnapotaka kuzungumza.",
    },
  },
  {
    title: { en: "Learning beyond the classroom", sw: "Kujifunza nje ya darasa" },
    body: {
      en: "Sports, songs, clubs and play help children grow confident and kind.",
      sw: "Michezo, nyimbo, klabu na kucheza huwasaidia watoto kujiamini na kuwa wema.",
    },
  },
];

function SchoolHome() {
  const school = useSchool();
  const { tr } = useLang();
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-12 md:grid-cols-2 md:py-20">
        <div>
          <p className="inline-flex items-center gap-1.5 text-sm font-bold uppercase tracking-widest text-primary">
            <MapPin className="size-4" />
            {school.town}, {school.region}
          </p>
          <h1 className="mt-4 text-4xl font-semibold leading-tight text-balance sm:text-6xl">
            {tr(school.tagline)}
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">{tr(school.intro)}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" className="rounded-full">
              <Link to="/$school/apply" params={{ school: school.slug }}>
                {tr({ en: "Apply online", sw: "Omba nafasi mtandaoni" })}
                <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="rounded-full">
              <Link to="/$school/contact" params={{ school: school.slug }}>
                {tr({ en: "Ask a question", sw: "Uliza swali" })}
              </Link>
            </Button>
          </div>
        </div>
        <div className="relative">
          <div
            className="absolute -bottom-4 -right-4 size-full rounded-3xl bg-sun"
            aria-hidden="true"
          />
          <img
            src={school.image}
            alt={tr({ en: `${school.name} grounds`, sw: `Mazingira ya ${school.name}` })}
            fetchPriority="high"
            width={1200}
            height={900}
            className="relative aspect-4/3 w-full rounded-3xl object-cover shadow-lg"
          />
        </div>
      </section>

      <section className="border-y border-border bg-secondary">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="text-3xl font-semibold sm:text-4xl">
            {tr({
              en: `Why families choose ${school.shortName}`,
              sw: `Kwa nini familia huchagua ${school.shortName}`,
            })}
          </h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {REASONS.map((r, i) => (
              <div key={r.title.en} className="rounded-2xl bg-card p-7 shadow-sm">
                <span className="font-display text-4xl font-semibold text-primary">0{i + 1}</span>
                <h3 className="mt-3 text-xl font-semibold">{tr(r.title)}</h3>
                <p className="mt-2 text-muted-foreground">{tr(r.body)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="text-3xl font-semibold sm:text-4xl">
          {tr({ en: "Two stages of learning", sw: "Hatua mbili za kujifunza" })}
        </h2>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-border bg-card p-7">
            <Baby className="size-9 text-primary" />
            <h3 className="mt-4 text-2xl font-semibold">
              {tr({ en: "Pre-primary", sw: "Elimu ya awali" })}
            </h3>
            <p className="mt-2 text-muted-foreground">
              {tr({
                en: "Baby Class, Middle Class and Pre-Unit: learning through play, songs and stories.",
                sw: "Baby Class, Middle Class na Pre-Unit: kujifunza kupitia michezo, nyimbo na hadithi.",
              })}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-7">
            <GraduationCap className="size-9 text-primary" />
            <h3 className="mt-4 text-2xl font-semibold">
              {tr({ en: "Primary", sw: "Elimu ya msingi" })}
            </h3>
            <p className="mt-2 text-muted-foreground">
              {tr({
                en: "Standard I to VII: a full primary education that prepares children for secondary school.",
                sw: "Darasa la Kwanza hadi la Saba: elimu kamili ya msingi inayowaandaa watoto kwa sekondari.",
              })}
            </p>
          </div>
        </div>
        <Link
          to="/$school/academics"
          params={{ school: school.slug }}
          className="mt-8 inline-flex items-center gap-2 font-bold text-primary underline-offset-4 hover:underline"
        >
          {tr({ en: "See what children learn", sw: "Tazama watoto wanachojifunza" })}
          <ArrowRight className="size-4" />
        </Link>
      </section>

      <section className="bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-5 py-14 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-3xl font-semibold">
              {tr({
                en: "Places are open for the new school year",
                sw: "Nafasi ziko wazi kwa mwaka mpya wa masomo",
              })}
            </h2>
            <p className="mt-2 opacity-90">
              {tr({
                en: "Apply online in a few minutes. We will call you back.",
                sw: "Omba mtandaoni kwa dakika chache. Tutakupigia.",
              })}
            </p>
          </div>
          <Button
            asChild
            size="lg"
            className="shrink-0 rounded-full bg-sun text-sun-foreground hover:bg-sun/85"
          >
            <Link to="/$school/apply" params={{ school: school.slug }}>
              {tr({ en: "Start an application", sw: "Anza maombi" })}
            </Link>
          </Button>
        </div>
      </section>
    </>
  );
}
