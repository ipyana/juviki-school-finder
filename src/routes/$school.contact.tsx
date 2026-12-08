import { createFileRoute, Link } from "@tanstack/react-router";
import { MapPin, Phone } from "lucide-react";

import { EnquiryForm } from "@/components/site/EnquiryForm";
import { PageIntro } from "@/components/site/PageIntro";
import { useLang } from "@/lib/i18n";
import { formatPhone, SCHOOLS, schoolHead, useSchool } from "@/lib/schools";

export const Route = createFileRoute("/$school/contact")({
  head: ({ params }) =>
    schoolHead(
      params.school,
      "Contact",
      "Send the school office a question and find where we are.",
    ),
  component: Contact,
});

function Contact() {
  const school = useSchool();
  const { tr } = useLang();
  const other = SCHOOLS.find((s) => s.slug !== school.slug);
  return (
    <>
      <PageIntro
        eyebrow={tr({ en: "Contact", sw: "Mawasiliano" })}
        title={tr({ en: "We would love to hear from you", sw: "Tungependa kusikia kutoka kwako" })}
        lead={tr({
          en: "Call the school office, or send your question and we will call you back.",
          sw: "Piga simu ofisi ya shule, au tuma swali lako nasi tutakupigia.",
        })}
      />
      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[1fr_1.4fr]">
        <div className="space-y-6">
          <div className="rounded-2xl border border-border bg-card p-7">
            <MapPin className="size-8 text-primary" />
            <h2 className="mt-3 text-2xl font-semibold">
              {tr({ en: "Where we are", sw: "Mahali tulipo" })}
            </h2>
            <p className="mt-2 text-muted-foreground">
              {school.name}
              <br />
              {school.town}, {school.region}
              <br />
              Tanzania
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-7">
            <Phone className="size-8 text-primary" />
            <h2 className="mt-3 text-2xl font-semibold">
              {tr({ en: "Call us", sw: "Tupigie simu" })}
            </h2>
            <a
              href={`tel:${school.phone}`}
              className="mt-2 inline-block text-xl font-bold text-primary hover:underline"
            >
              {formatPhone(school.phone)}
            </a>
          </div>
          {other ? (
            <div className="rounded-2xl bg-secondary p-7">
              <h2 className="text-lg font-semibold">
                {tr({ en: `Closer to ${other.town}?`, sw: `Uko karibu na ${other.town}?` })}
              </h2>
              <Link
                to="/$school"
                params={{ school: other.slug }}
                className="mt-2 inline-block font-bold text-primary underline underline-offset-4"
              >
                {other.name}
              </Link>
            </div>
          ) : null}
        </div>
        <EnquiryForm school={school} />
      </section>
    </>
  );
}
