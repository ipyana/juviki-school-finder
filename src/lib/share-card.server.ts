import { findPhoto, loadSiteSections } from "@juviki/core/content.server";
import { readUpload } from "@juviki/core/storage.server";
import sharp from "sharp";

import groupCard from "@/assets/share/group.jpg?inline";
import juvikiCard from "@/assets/share/juviki.jpg?inline";
import riversideCard from "@/assets/share/riverside.jpg?inline";
import { getGroupSiteContent } from "@/content/group-site";
import { getSchoolSiteContent } from "@/content/school-site";

import { getSchool } from "./schools";
import type { SiteId } from "./site-host";

const CARDS: Record<SiteId, string> = {
  group: groupCard,
  riverside: riversideCard,
  juviki: juvikiCard,
};

/** Where the crest sits on every card; an uploaded logo covers exactly this square. */
const LOGO_BOX = { left: 480, top: 36, size: 240 };

/** The last card drawn for each site, so the logo is only processed when it changes. */
const drawn = new Map<SiteId, { logo: string; card: Buffer }>();

async function currentLogo(site: SiteId): Promise<string> {
  const sections = await loadSiteSections(site);
  const school = getSchool(site);
  const content = school ? getSchoolSiteContent(school, sections) : getGroupSiteContent(sections);
  return content.branding.logo;
}

/** The card with the crest, as shipped with the site. */
export function builtInCard(site: SiteId): Buffer {
  return Buffer.from(CARDS[site].slice(CARDS[site].indexOf(",") + 1), "base64");
}

/** The site's preview card with its uploaded logo, or with the crest when it has none. */
export async function shareCard(site: SiteId): Promise<Buffer> {
  const builtIn = builtInCard(site);
  const logo = await currentLogo(site);
  if (!logo.startsWith("/media/")) return builtIn;

  const ready = drawn.get(site);
  if (ready?.logo === logo) return ready.card;

  const storagePath = logo.slice("/media/".length).split("/").map(decodeURIComponent).join("/");
  const upload = await findPhoto(storagePath, { publishedOnly: true });
  if (!upload) return builtIn;
  const picture = await sharp(await readUpload(upload.storagePath))
    .rotate()
    .resize(LOGO_BOX.size, LOGO_BOX.size, { fit: "contain", background: "#ffffff" })
    .flatten({ background: "#ffffff" })
    .png()
    .toBuffer();
  const card = await sharp(builtIn)
    .composite([{ input: picture, left: LOGO_BOX.left, top: LOGO_BOX.top }])
    .jpeg({ quality: 90 })
    .toBuffer();
  drawn.set(site, { logo, card });
  return card;
}
