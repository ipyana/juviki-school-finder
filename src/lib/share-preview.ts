import { findSchool, type SchoolInfo } from "@juviki/core/schools";

import { cardText, cardVersion } from "./share-card";
import { siteOrigin, type SiteId } from "./site-host";

/** The picture and address WhatsApp, Facebook and others show when a page is shared. */
export function sharePreviewMeta({
  site,
  schools,
  path,
  logo,
}: {
  site: SiteId;
  /** The schools visitors can see. */
  schools: readonly SchoolInfo[];
  path: string;
  logo: string;
}) {
  const text = cardText(site, schools);
  if (!text) return [];
  const origin = siteOrigin(findSchool(schools, site) ?? null);
  const image = `${origin}/share/${site}.jpg?v=${cardVersion(site, text, logo)}`;
  const alt = `${text.title} logo`;
  return [
    { property: "og:site_name", content: text.title },
    { property: "og:url", content: origin + (path.replace(/\/+$/, "") || "/") },
    { property: "og:image", content: image },
    { property: "og:image:type", content: "image/jpeg" },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: alt },
    { name: "twitter:image", content: image },
    { name: "twitter:image:alt", content: alt },
  ];
}
