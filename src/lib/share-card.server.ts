import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { findPhoto, loadSiteSections } from "@juviki/core/content.server";
import { findSchool, type SchoolInfo } from "@juviki/core/schools";
import { readUpload } from "@juviki/core/storage.server";
import sharp, { type OverlayOptions } from "sharp";

import displayFont from "@/assets/fonts/fraunces-600.ttf?inline";
import textFont from "@/assets/fonts/nunito-sans-700.ttf?inline";
import groupCard from "@/assets/share/group.jpg?inline";
import juvikiCard from "@/assets/share/juviki.jpg?inline";
import riversideCard from "@/assets/share/riverside.jpg?inline";
import { getGroupSiteContent } from "@/content/group-site";
import { getSchoolSiteContent } from "@/content/school-site";

import { toSchool } from "./schools";
import { cardText, isShippedCard, type CardText } from "./share-card";
import type { SiteId } from "./site-host";

/** The cards shipped with the site, as data: addresses. */
const CARDS: Partial<Record<SiteId, string>> = {
  group: groupCard,
  riverside: riversideCard,
  juviki: juvikiCard,
};

const fileData = (dataUrl: string) =>
  Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64");

const WIDTH = 1200;
const HEIGHT = 630;
/** Where the crest sits on every card; an uploaded logo covers exactly this square. */
const LOGO_BOX = { left: 480, top: 36, size: 240 };
/** The bar with the address across the bottom. */
const BAR_TOP = 562;
const SUN = "#f8c736";
const INK = "#122430";

/** The fonts as files, which is how the drawing library takes them; the server has none itself. */
let fontFiles: { display: string; text: string } | undefined;
function fonts() {
  if (!fontFiles) {
    const folder = mkdtempSync(path.join(tmpdir(), "juviki-fonts-"));
    const save = (name: string, font: string) => {
      const file = path.join(folder, name);
      writeFileSync(file, fileData(font));
      return file;
    };
    fontFiles = {
      display: save("display.ttf", displayFont),
      text: save("text.ttf", textFont),
    };
  }
  return fontFiles;
}

/** School names and towns are text, never markup for the drawing library. */
const escape = (text: string) =>
  text.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c] ?? c);

interface Words {
  text: string;
  font: "display" | "text";
  size: number;
  color: string;
}

async function drawWords({ text, font, size, color }: Words) {
  const { data, info } = await sharp({
    text: {
      text: `<span foreground="${color}">${escape(text)}</span>`,
      font: `${font === "display" ? "Juviki Card Display" : "Juviki Card Text"} ${size}`,
      fontfile: fonts()[font],
      align: "centre",
      rgba: true,
      // Points and pixels are the same size at 72.
      dpi: 72,
    },
  })
    .png()
    .toBuffer({ resolveWithObject: true });
  return { input: data, width: info.width, height: info.height };
}

/** The same words in a smaller size when they are wider than `max`. */
async function drawFitting(words: Words, max: number) {
  const drawn = await drawWords(words);
  if (drawn.width <= max) return drawn;
  return drawWords({ ...words, size: Math.floor((words.size * max) / drawn.width) });
}

/** A long name on two lines of about the same length. */
function inLines(title: string): string {
  const words = title.split(" ");
  if (title.length <= 18 || words.length < 2) return title;
  const breaks = words.slice(1).map((_, i) => {
    const lines = [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")];
    return { lines, longest: Math.max(...lines.map((l) => l.length)) };
  });
  return breaks.reduce((a, b) => (b.longest < a.longest ? b : a)).lines.join("\n");
}

/** A card in the same design as the shipped ones, for schools added or renamed in the portal. */
async function drawCard({ title, subtitle, address, color }: CardText): Promise<Buffer> {
  const shapes = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
    <rect width="100%" height="100%" fill="#ffffff"/>
    <circle cx="20" cy="40" r="210" fill="${color}"/><circle cx="235" cy="175" r="45" fill="${SUN}"/>
    <circle cx="1200" cy="90" r="210" fill="${SUN}"/><circle cx="975" cy="255" r="35" fill="${color}"/>
    <g transform="translate(480 36) scale(3.75)">
      <path d="M32 4 8 12v18c0 15 10 25 24 30 14-5 24-15 24-30V12z" fill="${color}"/>
      <circle cx="32" cy="24" r="8" fill="${SUN}"/>
      <path d="M14 40c6-4 12-4 18 0 6-4 12-4 18 0v6c-6-4-12-4-18 0-6-4-12-4-18 0z" fill="#ffffff"/>
    </g>
    <rect y="554" width="100%" height="8" fill="${SUN}"/>
    <rect y="${BAR_TOP}" width="100%" height="68" fill="${color}"/>
  </svg>`;
  const [name, place, web] = await Promise.all([
    drawFitting({ text: inLines(title), font: "display", size: 58, color: INK }, 1000),
    drawFitting({ text: subtitle.join("\n"), font: "text", size: 30, color }, 1000),
    drawFitting({ text: address, font: "text", size: 28, color: "#ffffff" }, 1000),
  ]);
  const gap = 26;
  const from = LOGO_BOX.top + LOGO_BOX.size;
  const top = from + Math.max(0, (554 - from - name.height - gap - place.height) / 2);
  const centred = (words: { input: Buffer; width: number }, y: number): OverlayOptions => ({
    input: words.input,
    left: Math.round((WIDTH - words.width) / 2),
    top: Math.round(y),
  });
  return sharp(Buffer.from(shapes))
    .composite([
      centred(name, top),
      centred(place, top + name.height + gap),
      centred(web, BAR_TOP + (HEIGHT - BAR_TOP - web.height) / 2),
    ])
    .flatten({ background: "#ffffff" })
    .jpeg({ quality: 90 })
    .toBuffer();
}

/** The last card made for each site, so it is only drawn again when it changes. */
const drawn = new Map<SiteId, { key: string; card: Buffer }>();

async function currentLogo(site: SiteId, schools: readonly SchoolInfo[]): Promise<string> {
  const sections = await loadSiteSections(site);
  const school = findSchool(schools, site);
  const content = school
    ? getSchoolSiteContent(toSchool(school), sections)
    : getGroupSiteContent(sections);
  return content.branding.logo;
}

/** A card shipped with the site, for when the right one can't be drawn. */
export const shippedCard = (site: SiteId): Buffer => fileData(CARDS[site] ?? groupCard);

/**
 * The site's preview card with its uploaded logo, or with the crest when it has none. Null when
 * visitors can't see such a school.
 */
export async function shareCard(
  site: SiteId,
  schools: readonly SchoolInfo[],
): Promise<Buffer | null> {
  const text = cardText(site, schools);
  if (!text) return null;
  const logo = await currentLogo(site, schools);
  const key = JSON.stringify([text, logo]);
  const ready = drawn.get(site);
  if (ready?.key === key) return ready.card;

  const base = CARDS[site] && isShippedCard(site, text) ? shippedCard(site) : await drawCard(text);
  const card = await withLogo(base, logo);
  drawn.set(site, { key, card });
  return card;
}

async function withLogo(base: Buffer, logo: string): Promise<Buffer> {
  if (!logo.startsWith("/media/")) return base;
  const storagePath = logo.slice("/media/".length).split("/").map(decodeURIComponent).join("/");
  const upload = await findPhoto(storagePath, { publishedOnly: true });
  if (!upload) return base;
  const picture = await sharp(await readUpload(upload.storagePath))
    .rotate()
    .resize(LOGO_BOX.size, LOGO_BOX.size, { fit: "contain", background: "#ffffff" })
    .flatten({ background: "#ffffff" })
    .png()
    .toBuffer();
  return sharp(base)
    .composite([{ input: picture, left: LOGO_BOX.left, top: LOGO_BOX.top }])
    .jpeg({ quality: 90 })
    .toBuffer();
}
