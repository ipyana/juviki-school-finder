import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

import { PageIntro } from "@/components/site/PageIntro";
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
        title={content.admissions
          ? tr({ en: content.admissions.title_en, sw: content.admissions.title_sw })
          : tr({
              en: `Joining ${school.shortName} is simple`,
              sw: `Kujiunga na ${school.shortName} ni rahisi`,
            })}
        lead={content.admissions
          ? tr({ en: content.admissions.body_en, sw: content.admissions.body_sw })
          : tr({
              en: "We welcome children into pre-primary and into Standard I to VII. Here is how it works.",
              sw: "Tunapokea watoto wa awali na wa Darasa la Kwanza hadi la Saba. Hivi ndivyo inavyofanyika.",
            })}
      />
      <section className="mx-auto max-w-6xl px-5 py-16">
        <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title.en} className="rounded-2xl border border-border bg-card p-6">
              <span className="flex size-10 items-center justify-center rounded-full bg-sun font-display text-lg font-semibold text-sun-foreground">
                {i + 1}
              </span>
              <h2 className="mt-4 text-xl font-semibold">{tr(s.title)}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{tr(s.body)}</p>
            </li>
          ))}
        </ol>
        <div className="mt-10 flex flex-wrap gap-3">
          <Button asChild size="lg" className="rounded-full">
            <Link to="/$school/apply" params={{ school: school.slug }}>
              {tr({ en: "Apply online", sw: "Omba nafasi mtandaoni" })}
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="rounded-full">
            <Link to="/$school/contact" params={{ school: school.slug }}>
              {tr({ en: "Send an enquiry", sw: "Tuma ombi la taarifa" })}
            </Link>
          </Button>
        </div>
      </section>
      <section className="border-t border-border bg-secondary">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="text-3xl font-semibold">
            {tr({ en: "What to prepare", sw: "Vitu vya kuandaa" })}
          </h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {PREPARE.map((p) => (
              <li
                key={p.en}
                className="rounded-xl border-l-4 border-sun bg-card px-5 py-4 shadow-sm"
              >
                {tr(p)}
              </li>
            ))}
          </ul>
          <div className="mt-12 border-t border-border pt-10">
            <h3 className="text-2xl font-semibold">
              {tr({ en: "School fees", sw: "Ada za shule" })}
            </h3>
            {content.fees.length > 0 ? (
              <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-card">
                {content.fees.map((fee) => (
                  <div
                    key={fee.id}
                    className="flex flex-col gap-2 border-b border-border p-5 last:border-b-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <h4 className="font-semibold">{tr({ en: fee.label_en, sw: fee.label_sw })}</h4>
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
              <p className="mt-4 max-w-2xl text-muted-foreground">
                {tr({
                  en: "For current school fees and term dates, please send an enquiry and the office will share the details.",
                  sw: "Kwa ada za shule na tarehe za mihula, tafadhali tuma ombi la taarifa na ofisi itakupa taarifa za sasa.",
                })}
              </p>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
