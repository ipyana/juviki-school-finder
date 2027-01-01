import { PREVIEW_SLUG, type ExtraPage } from "@juviki/core/site-content/pages";
import type { QueryClient } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";

import type { Text } from "./i18n";
import { publicPageQuery } from "./public-content";
import { pageMeta } from "./schools";
import type { SiteId } from "./site-host";

/** Optional text may be filled in for one language only; the other one is better than nothing. */
export const eitherLanguage = (text: Text): Text => ({
  en: text.en || text.sw,
  sw: text.sw || text.en,
});

export interface ExtraPageHead {
  tabTitle: Text;
  description: Text;
  /** False at the preview address, which search engines must not list. */
  listed: boolean;
}

/**
 * Loads an extra page before it shows, or answers "not found". `siteName` ends its tab title. The
 * preview address has no page until the portal hands one over, so it never answers "not found".
 */
export async function loadExtraPage(
  queryClient: QueryClient,
  site: SiteId,
  slug: string,
  siteName: string,
): Promise<ExtraPageHead> {
  const page: ExtraPage | null = await queryClient.ensureQueryData(publicPageQuery(site, slug));
  if (!page) {
    if (slug !== PREVIEW_SLUG) throw notFound();
    const title = { en: siteName, sw: "" };
    return { tabTitle: title, description: title, listed: false };
  }
  const { title, lead } = page;
  const description = page.description.en ? page.description : lead;
  return {
    tabTitle: { en: `${title.en} | ${siteName}`, sw: `${title.sw} | ${siteName}` },
    description: {
      en: description.en || `${title.en}, ${siteName}`,
      sw: description.sw,
    },
    listed: true,
  };
}

export const extraPageMeta = (head: ExtraPageHead) => [
  ...pageMeta(head.tabTitle.en, head.description.en),
  ...(head.listed ? [] : [{ name: "robots", content: "noindex" }]),
];
