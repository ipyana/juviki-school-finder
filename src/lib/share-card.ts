/*
 * What a shared-link card says, kept apart from drawing it (share-card.server.ts) so that pages
 * can put it in the card's address: apps that remember preview pictures then fetch the new one.
 */
import {
  BUILT_IN_SCHOOLS,
  findSchool,
  listInWords,
  ROOT_DOMAIN,
  SCHOOL_COLORS,
  schoolOrigin,
  schoolTowns,
  type SchoolInfo,
} from "@juviki/core/schools";

import type { SiteId } from "./site-host";

export interface CardText {
  title: string;
  /** Under the title, in the site's colour. */
  subtitle: string[];
  address: string;
  /** The site's main colour, as a hex code. */
  color: string;
}

/** Null when there is no such school. */
export function cardText(site: SiteId, schools: readonly SchoolInfo[]): CardText | null {
  if (site === "group") {
    return {
      title: "JUVIKI Schools",
      subtitle: ["Pre and Primary Schools", `in ${listInWords(schoolTowns(schools)).en}`],
      address: ROOT_DOMAIN,
      color: SCHOOL_COLORS.green.hex,
    };
  }
  const school = findSchool(schools, site);
  if (!school) return null;
  return {
    title: school.name,
    subtitle: [school.town],
    address: schoolOrigin(school).slice("https://".length) + (school.ownAddress ? "" : `/${site}`),
    color: SCHOOL_COLORS[school.color].hex,
  };
}

/** Whether the card shipped with the site still says the right things. */
export const isShippedCard = (site: SiteId, text: CardText) =>
  JSON.stringify(text) === JSON.stringify(cardText(site, BUILT_IN_SCHOOLS));

/** Changes whenever the card does: with the logo, and with the words on it. */
export function cardVersion(site: SiteId, text: CardText, logo: string): string {
  const picture = logo ? encodeURIComponent(logo.split("/").at(-1) ?? "") : "crest";
  if (isShippedCard(site, text)) return picture;
  let hash = 0;
  for (const c of JSON.stringify(text)) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
  return `${picture}-${hash.toString(36)}`;
}
