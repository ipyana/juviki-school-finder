import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock, Mail, MapPin, Phone } from "lucide-react";

import { EnquiryForm } from "@/components/site/EnquiryForm";
import { PageIntro } from "@/components/site/PageIntro";
import { Reveal } from "@/components/site/Reveal";
import { SectionHeading } from "@/components/site/SectionHeading";
import { getSchoolSiteContent } from "@/content/school-site";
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
  const contact = getSchoolSiteContent(school).contact;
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
      <section className="relative z-10 mx-auto -mt-10 max-w-7xl px-5">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              Icon: MapPin,
              title: { en: "Visit us", sw: "Tutembelee" },
              body: (
                <>
                  {tr(contact.address)}, {school.region}
                </>
              ),
            },
            {
              Icon: Phone,
              title: { en: "Call us", sw: "Tupigie simu" },
              body: (
                <a href={`tel:${school.phone}`} className="font-bold text-primary hover:underline">
                  {formatPhone(school.phone)}
                </a>
              ),
            },
            {
              Icon: Mail,
              title: { en: "Email us", sw: "Tutumie barua pepe" },
              body: (
                <a
                  href={`mailto:${contact.email}`}
                  className="break-all font-bold text-primary hover:underline"
                >
                  {contact.email}
                </a>
              ),
            },
            {
              Icon: Clock,
              title: { en: "Office hours", sw: "Saa za ofisi" },
              body: tr(contact.hours),
            },
          ].map(({ Icon, title, body }, i) => (
            <Reveal
              key={title.en}
              delay={i * 80}
              className="rounded-2xl bg-card p-6 shadow-lg ring-1 ring-border"
            >
              <span className="grid size-12 place-items-center rounded-full bg-primary text-primary-foreground">
                <Icon className="size-5" />
              </span>
              <h2 className="mt-4 text-xl font-semibold">{tr(title)}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{body}</p>
            </Reveal>
          ))}
        </div>
      </section>
      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-20 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <SectionHeading
            align="left"
            eyebrow={tr({ en: "Get in touch", sw: "Wasiliana nasi" })}
            title={tr({ en: "Send us your question", sw: "Tutumie swali lako" })}
            lead={tr({
              en: "Fill in the form and the school office will call you back, usually within one working day.",
              sw: "Jaza fomu na ofisi ya shule itakupigia, kwa kawaida ndani ya siku moja ya kazi.",
            })}
          />
          <div className="mt-8 overflow-hidden rounded-2xl">
            <img
              src={school.image}
              alt=""
              loading="lazy"
              className="aspect-4/3 w-full object-cover"
            />
          </div>
          {other ? (
            <div className="mt-6 rounded-2xl border-l-4 border-sun bg-secondary p-6">
              <h2 className="text-lg font-semibold">
                {tr({ en: `Closer to ${other.town}?`, sw: `Uko karibu na ${other.town}?` })}
              </h2>
              <Link
                to="/$school"
                params={{ school: other.slug }}
                className="mt-1 inline-block font-bold text-primary underline underline-offset-4"
              >
                {other.name}
              </Link>
            </div>
          ) : null}
        </div>
        <div className="[&>form]:border-t-4 [&>form]:border-t-primary">
          <EnquiryForm school={school} />
        </div>
      </section>
    </>
  );
}
