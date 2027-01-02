import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import heroImg from "@/assets/hero-juviki.jpg";
import { GroupFooter } from "@/components/group/GroupFooter";
import { GroupHeader } from "@/components/group/GroupHeader";
import { PageBlocks, PageNotFound } from "@/components/site/ExtraPage";
import { PageBanner } from "@/components/site/PageIntro";
import { getGroupSiteContent } from "@/content/group-site";
import { eitherLanguage, extraPageMeta, loadExtraPage } from "@/lib/extra-page";
import { useLang } from "@/lib/i18n";
import { publicGroupContentQuery, publicPageQuery } from "@/lib/public-content";
import { sharePreviewMeta } from "@/lib/share-preview";
import { useGroupContent } from "@/lib/site-content";
import { currentHost } from "@/lib/site-host";

/** An extra page super admins added to the main JUVIKI Schools site. */
export const Route = createFileRoute("/pages/$page")({
  loader: async ({ context, params }) => {
    const { sections } = await context.queryClient.ensureQueryData(publicGroupContentQuery);
    const head = await loadExtraPage(context.queryClient, "group", params.page, "JUVIKI Schools");
    return { ...head, schools: context.schools, logo: getGroupSiteContent(sections).branding.logo };
  },
  head: ({ loaderData, params }) =>
    loaderData
      ? {
          meta: [
            ...extraPageMeta(loaderData),
            ...sharePreviewMeta({
              site: "group",
              schools: loaderData.schools,
              path: `/pages/${params.page}`,
              logo: loaderData.logo,
            }),
          ],
        }
      : {},
  component: GroupExtraPage,
  notFoundComponent: NotFound,
});

function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <GroupHeader onMainPage={false} />
      <main className="flex-1">{children}</main>
      <GroupFooter external={currentHost().onOwnDomain} onMainPage={false} />
    </div>
  );
}

function GroupExtraPage() {
  const { tr } = useLang();
  const { links } = useGroupContent();
  const { data: page } = useSuspenseQuery(publicPageQuery("group", Route.useParams().page));
  return (
    <Frame>
      {page ? (
        <>
          <PageBanner
            eyebrow={tr(page.title)}
            title={tr(page.title)}
            lead={tr(eitherLanguage(page.lead))}
            image={page.banner || heroImg}
            home={{ to: "/" }}
          />
          <PageBlocks blocks={page.blocks} links={links} />
        </>
      ) : null}
    </Frame>
  );
}

function NotFound() {
  const { tr } = useLang();
  return (
    <Frame>
      <PageNotFound>
        <Link
          to="/"
          className="inline-block rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground"
        >
          {tr({ en: "Go to the home page", sw: "Nenda ukurasa wa mwanzo" })}
        </Link>
      </PageNotFound>
    </Frame>
  );
}
