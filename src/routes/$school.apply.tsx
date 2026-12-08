import { createFileRoute } from "@tanstack/react-router";

import { ApplicationForm } from "@/components/site/ApplicationForm";
import { PageIntro } from "@/components/site/PageIntro";
import { useLang } from "@/lib/i18n";
import { schoolHead, useSchool } from "@/lib/schools";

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
      <section className="mx-auto max-w-3xl px-5 py-14">
        <ApplicationForm school={school} />
      </section>
    </>
  );
}
