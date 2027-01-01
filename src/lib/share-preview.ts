import { siteOrigin, type SiteId } from "./site-host";

/** Changes with the logo, so apps that remember preview pictures fetch the new one. */
function cardVersion(logo: string): string {
  return logo ? encodeURIComponent(logo.split("/").at(-1) ?? "") : "crest";
}

/** The picture and address WhatsApp, Facebook and others show when a page is shared. */
export function sharePreviewMeta({
  site,
  siteName,
  path,
  logo,
}: {
  site: SiteId;
  siteName: string;
  path: string;
  logo: string;
}) {
  const origin = siteOrigin(site);
  const image = `${origin}/share/${site}.jpg?v=${cardVersion(logo)}`;
  const alt = `${siteName} logo`;
  return [
    { property: "og:site_name", content: siteName },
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
