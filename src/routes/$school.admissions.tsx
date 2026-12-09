import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

import { ArrowRight, CircleCheck } from "lucide-react";

import { PageIntro } from "@/components/site/PageIntro";
import { Reveal } from "@/components/site/Reveal";
import { SectionHeading } from "@/components/site/SectionHeading";
import { Button } from "@/components/ui/button";
import { useLang, type Text } from "@/lib/i18n";
import { publicSchoolContentQuery } from "@/lib/public-content";
import { getSchool, schoolHead, useSchool } from "@/lib/schools";

export const Route = createFileRoute("/$school/admissions")({
  head: ({ params }) =>
    schoolHead(
      params.school,
      "Admissions",
      "How to enrol your child: the steps, what to prepare, and the online application.",
    ),
  loader: ({ context, params }) => {
    const school = getSchool(params.school);
    if (!school) return null;
    return context.queryClient.ensureQueryData(publicSchoolContentQuery(school.slug));
  },
  component: Admissions,
});

const STEPS: { title: Text; body: Text }[] = [
  {
    title: { en: "Ask us anything", sw: "Uliza swali lolote" },
    body: {
      en: "Send an enquiry and the school office will call you back.",
      sw: "Tuma ombi la taarifa na ofisi ya shule itakupigia.",
    },
  },
  {
    title: { en: "Apply online", sw: "Omba nafasi mtandaoni" },
    body: {
      en: "Fill in the application form with your child's details.",
      sw: "Jaza fomu ya maombi kwa taarifa za mtoto wako.",
    },
  },
  {
    title: { en: "Visit the school", sw: "Tembelea shule" },
    body: {
      en: "We invite you and your child for a visit and a friendly assessment.",
      sw: "Tunakukaribisha wewe na mtoto wako kutembelea shule na kufanya usaili wa kirafiki.",
    },
  },
  {
    title: { en: "Confirm the place", sw: "Thibitisha nafasi" },
    body: {
      en: "Complete registration and your child is ready to start.",
      sw: "Kamilisha usajili na mtoto wako yuko tayari kuanza.",
    },
  },
];

const PREPARE: Text[] = [
  { en: "Copy of the child's birth certificate", sw: "Nakala ya cheti cha kuzaliwa cha mtoto" },
  { en: "Passport-size photos of the child", sw: "Picha ndogo (passport size) za mtoto" },
  {
    en: "Latest school report, if moving from another school",
    sw: "Ripoti ya mwisho ya shule, kama anahama kutoka shule nyingine",
  },
  { en: "Clinic card for pre-primary children", sw: "Kadi ya kliniki kwa watoto wa awali" },
];

function Admissions() {
  const school = useSchool();
  const { tr } = useLang();
  const { data: content } = useSuspenseQuery(publicSchoolContentQuery(school.slug));
  return (
    <>
      <PageIntro
        eyebrow={tr({ en: "Admissions", sw: "Udahili" })}
        title={
          content.admissions
            ? tr({ en: content.admissions.title_en, sw: content.admissions.title_sw })
            : tr({
                en: `Joining ${school.shortName} is simple`,
                sw: `Kujiunga na ${school.shortName} ni rahisi`,
              })
        }
        lead={
          content.admissions
            ? tr({ en: content.admissions.body_en, sw: content.admissions.body_sw })
            : tr({
                en: "We welcome children into pre-primary and into Standard I to VII. Here is how it works.",
                sw: "Tunapokea watoto wa awali na wa Darasa la Kwanza hadi la Saba. Hivi ndivyo inavyofanyika.",
              })
        }
      />
      <section className="mx-auto max-w-7xl px-5 py-20 lg:py-28">
        <SectionHeading
          eyebrow={tr({ en: "How to apply", sw: "Jinsi ya kuomba" })}
          title={tr({ en: "Four simple steps", sw: "Hatua nne rahisi" })}
        />
        <ol className="relative mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <span
            className="absolute left-[12.5%] right-[12.5%] top-8 hidden h-0.5 bg-gradient-to-r from-primary via-sun to-primary lg:block"
            aria-hidden="true"
          />
          {STEPS.map((s, i) => (
            <Reveal as="li" key={s.title.en} delay={i * 120} className="relative text-center">
              <span className="relative mx-auto grid size-16 place-items-center rounded-full border-4 border-background bg-primary font-display text-2xl font-semibold text-primary-foreground shadow-md">
                {i + 1}
              </span>
              <h2 className="mt-5 text-xl font-semibold">{tr(s.title)}</h2>
              <p className="mx-auto mt-2 max-w-xs text-sm text-muted-foreground">{tr(s.body)}</p>
            </Reveal>
          ))}
        </ol>
        <div className="mt-14 flex flex-wrap justify-center gap-3">
          <Button
            asChild
            size="lg"
            className="h-12 rounded-full bg-sun px-7 text-sun-foreground hover:bg-sun/90"
          >
            <Link to="/$school/apply" params={{ school: school.slug }}>
              {tr({ en: "Apply online", sw: "Omba nafasi mtandaoni" })}
              <ArrowRight />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="h-12 rounded-full px-7">
            <Link to="/$school/contact" params={{ school: school.slug }}>
              {tr({ en: "Send an enquiry", sw: "Tuma ombi la taarifa" })}
            </Link>
          </Button>
        </div>
      </section>
      <section className="bg-secondary">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 lg:grid-cols-[1fr_1.2fr] lg:py-28">
          <Reveal>
            <SectionHeading
              align="left"
              eyebrow={tr({ en: "Requirements", sw: "Mahitaji" })}
              title={tr({ en: "What to prepare", sw: "Vitu vya kuandaa" })}
            />
            <ul className="mt-8 space-y-3">
              {PREPARE.map((p) => (
                <li
                  key={p.en}
                  className="flex items-start gap-3 rounded-xl bg-card px-5 py-4 shadow-sm"
                >
                  <CircleCheck className="mt-0.5 size-5 shrink-0 text-primary" />
                  {tr(p)}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={120}>
            <SectionHeading
              align="left"
              eyebrow={tr({ en: "Fees", sw: "Ada" })}
              title={tr({ en: "School fees", sw: "Ada za shule" })}
            />
            {content.fees.length > 0 ? (
              <div className="mt-8 overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-border">
                <div className="flex justify-between bg-primary px-6 py-3 text-xs font-bold uppercase tracking-widest text-primary-foreground">
                  <span>{tr({ en: "Item", sw: "Kipengele" })}</span>
                  <span>TZS</span>
                </div>
                {content.fees.map((fee) => (
                  <div
                    key={fee.id}
                    className="flex flex-col gap-2 border-b border-border px-6 py-5 last:border-b-0 even:bg-muted/50 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <h3 className="font-sans font-bold">
                        {tr({ en: fee.label_en, sw: fee.label_sw })}
                      </h3>
                      {fee.details_en || fee.details_sw ? (
                        <p className="mt-1 text-sm text-muted-foreground">
                          {tr({ en: fee.details_en, sw: fee.details_sw })}
                        </p>
                      ) : null}
                    </div>
                    <p className="shrink-0 text-lg font-bold text-primary">
                      TZS {fee.amount.toLocaleString("en-TZ")}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-8 rounded-2xl bg-card p-7 shadow-sm ring-1 ring-border">
                <p className="text-muted-foreground">
                  {tr({
                    en: "For current school fees and term dates, please send an enquiry and the office will share the details.",
                    sw: "Kwa ada za shule na tarehe za mihula, tafadhali tuma ombi la taarifa na ofisi itakupa taarifa za sasa.",
                  })}
                </p>
                <Link
                  to="/$school/contact"
                  params={{ school: school.slug }}
                  className="mt-4 inline-flex items-center gap-2 font-bold text-primary"
                >
                  {tr({ en: "Ask about fees", sw: "Uliza kuhusu ada" })}
                  <ArrowRight className="size-4" />
                </Link>
              </div>
            )}
          </Reveal>
        </div>
      </section>
    </>
  );
}
