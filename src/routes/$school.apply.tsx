import { createFileRoute } from "@tanstack/react-router";
import { Phone } from "lucide-react";

import { ApplicationForm } from "@/components/site/ApplicationForm";
import { PageIntro } from "@/components/site/PageIntro";
import { useLang } from "@/lib/i18n";
import { formatPhone, schoolHead, useSchool } from "@/lib/schools";

export const Route = createFileRoute("/$school/apply")({
  head: ({ params }) =>
    schoolHead(
      params.school,
      "Apply online",
      "Apply for a place for your child with our online application form.",
    ),
  component: Apply,
});

function Apply() {
  const school = useSchool();
  const { tr } = useLang();
  return (
    <>
      <PageIntro
        eyebrow={tr({ en: "Online application", sw: "Maombi mtandaoni" })}
        title={tr({ en: `Apply to ${school.name}`, sw: `Omba nafasi ${school.name}` })}
        lead={tr({
          en: "It takes a few minutes. Once we receive your application, the school office will call you.",
          sw: "Inachukua dakika chache. Tukipokea maombi yako, ofisi ya shule itakupigia.",
        })}
      />
      <section className="mx-auto grid max-w-7xl gap-10 px-5 py-16 lg:grid-cols-[1fr_2fr] lg:py-20">
        <aside className="space-y-6 lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-2xl bg-primary p-7 text-primary-foreground">
            <h2 className="text-2xl font-semibold">
              {tr({ en: "What happens next", sw: "Kinachofuata" })}
            </h2>
            <ol className="mt-5 space-y-4 text-sm">
              {[
                { en: "We receive your application.", sw: "Tunapokea maombi yako." },
                {
                  en: "The office calls you within two working days.",
                  sw: "Ofisi inakupigia ndani ya siku mbili za kazi.",
                },
                {
                  en: "You visit the school with your child.",
                  sw: "Unatembelea shule pamoja na mtoto wako.",
                },
                { en: "You confirm the place.", sw: "Unathibitisha nafasi." },
              ].map((step, i) => (
                <li key={step.en} className="flex gap-3">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-sun text-xs font-bold text-sun-foreground">
                    {i + 1}
                  </span>
                  <span className="pt-1 opacity-90">{tr(step)}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="rounded-2xl bg-secondary p-7">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Phone className="size-5 text-primary" />
              {tr({ en: "Need help?", sw: "Unahitaji msaada?" })}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {tr({
                en: "Call the school office and we will help you fill in the form.",
                sw: "Piga simu ofisi ya shule nasi tutakusaidia kujaza fomu.",
              })}
            </p>
            <a
              href={`tel:${school.phone}`}
              className="mt-3 inline-block text-lg font-bold text-primary hover:underline"
            >
              {formatPhone(school.phone)}
            </a>
          </div>
        </aside>
        <div className="[&>form]:border-t-4 [&>form]:border-t-primary">
          <ApplicationForm school={school} />
        </div>
      </section>
    </>
  );
}
