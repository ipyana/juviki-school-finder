import { findSchool } from "@juviki/core/schools";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";

import { PageBlocks, PageNotFound } from "@/components/site/ExtraPage";
import { PageIntro } from "@/components/site/PageIntro";
import { eitherLanguage, extraPageMeta, loadExtraPage } from "@/lib/extra-page";
import { useLang } from "@/lib/i18n";
import { publicPageQuery } from "@/lib/public-content";
import { useSchool } from "@/lib/schools";
import { useSiteContent } from "@/lib/site-content";

/** An extra page staff added to a school's site. The built-in pages' own routes come first. */
export const Route = createFileRoute("/$school/$page")({
  loader: ({ context, params }) => {
    const school = findSchool(context.schools, params.school);
    if (!school) throw notFound();
    const siteName = `${school.name}, ${school.town}`;
    return loadExtraPage(context.queryClient, school.slug, params.page, siteName);
  },
  head: ({ loaderData }) => (loaderData ? { meta: extraPageMeta(loaderData) } : {}),
  component: SchoolExtraPage,
  notFoundComponent: NotFound,
});

function SchoolExtraPage() {
  const { tr } = useLang();
  const { school, cms } = useSiteContent();
  const { data: page } = useSuspenseQuery(publicPageQuery(school.slug, Route.useParams().page));
  if (!page) return null;
  return (
    <>
      <PageIntro
        eyebrow={tr(page.title)}
        title={tr(page.title)}
        lead={tr(eitherLanguage(page.lead))}
        image={page.banner}
      />
      <PageBlocks blocks={page.blocks} links={{ site: school.slug, pages: cms.pages }} />
    </>
  );
}

function NotFound() {
  const { tr } = useLang();
  const school = useSchool();
  return (
    <PageNotFound>
      <Link
        to="/$school"
        params={{ school: school.slug }}
        className="inline-block rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground"
      >
        {tr({ en: "Go to the home page", sw: "Nenda ukurasa wa mwanzo" })}
      </Link>
    </PageNotFound>
  );
}
