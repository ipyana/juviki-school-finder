/*
 * Extra pages staff add to a website (table site_pages). A page is a title, an introduction and
 * any number of blocks; like the website's sections, it is described with fields, so the portal
 * draws the form and the server checks it from the same list.
 */
import { fillMissing, objectSchema, type Field, type JsonValue, type Text } from "./fields";
import type { SiteScope } from "./links";

export interface PageBlock {
  heading: Text;
  body: Text;
  /** A picture address, or "" for none. */
  image: string;
  imageAlt: Text;
  layout: "right" | "left" | "wide";
  buttonLabel: Text;
  buttonLink: string;
}

export interface PageContent {
  title: Text;
  lead: Text;
  /** For search results and shared links; empty to use the introduction. */
  description: Text;
  /** A picture address, or "" for the site's own banner. */
  banner: string;
  blocks: PageBlock[];
}

/** What menus and lists need to know about an extra page. */
export interface PageLink {
  id: string;
  slug: string;
  title: Text;
  is_published: boolean;
}

/** An extra page as the portal edits it: everything in one object, like its form. */
export interface ExtraPage extends PageContent {
  id: string;
  slug: string;
  is_published: boolean;
}

/** The address where the portal previews a page being written. No real page can have it. */
export const PREVIEW_SLUG = "_preview";

/** Addresses the website already uses. */
const RESERVED_SLUGS = ["home", "about", "academics", "admissions", "apply", "contact", "news"];

export const isReservedSlug = (slug: string) => RESERVED_SLUGS.includes(slug);

/** "Our school uniform!" -> "our-school-uniform" */
export function slugify(title: string): string {
  return title
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 60)
    .replace(/^-+|-+$/g, "");
}

const t = (en: string, sw: string): Text => ({ en, sw });

export const SLUG_FIELD: Field = {
  key: "slug",
  label: t("Page address", "Anwani ya ukurasa"),
  help: t(
    "The last part of the page's web address, e.g. school-uniform. Changing it later breaks links people have already shared.",
    "Sehemu ya mwisho ya anwani ya ukurasa, mfano sare-za-shule. Ukiibadilisha baadaye, viungo vilivyokwisha kushirikiwa havitafanya kazi.",
  ),
  kind: "plain",
  format: "slug",
};

/** Everything on a page except its address. */
export const pageFields = (scope: SiteScope): Field[] => [
  { key: "title", label: t("Page title", "Kichwa cha ukurasa"), kind: "text", max: 120 },
  {
    key: "lead",
    label: t("Introduction", "Utangulizi"),
    help: t("A sentence or two under the title.", "Sentensi moja au mbili chini ya kichwa."),
    kind: "longtext",
    max: 600,
    optional: true,
  },
  {
    key: "blocks",
    label: t("Page content", "Maudhui ya ukurasa"),
    kind: "list",
    itemTitle: "heading",
    max: 20,
    item: [
      { key: "heading", label: t("Heading", "Kichwa"), kind: "text", optional: true },
      {
        key: "body",
        label: t("Text", "Maandishi"),
        help: t(
          "Leave a blank line between paragraphs. Start a line with - to make a list.",
          "Acha mstari mtupu kati ya aya. Anza mstari kwa - kutengeneza orodha.",
        ),
        kind: "longtext",
        max: 8000,
        optional: true,
      },
      { key: "image", label: t("Picture", "Picha"), kind: "image", optional: true },
      {
        key: "imageAlt",
        label: t("Picture description for screen readers", "Maelezo ya picha kwa wasioona"),
        kind: "text",
        optional: true,
      },
      {
        key: "layout",
        label: t("Where the picture goes", "Picha ikae wapi"),
        kind: "choice",
        options: [
          { value: "right", label: t("Right of the text", "Kulia kwa maandishi") },
          { value: "left", label: t("Left of the text", "Kushoto kwa maandishi") },
          { value: "wide", label: t("Wide, above the text", "Pana, juu ya maandishi") },
        ],
      },
      {
        key: "buttonLabel",
        label: t("Button", "Kitufe"),
        help: t(
          "Shown when it has both words and a link.",
          "Huonekana kikiwa na maneno na kiungo.",
        ),
        kind: "text",
        max: 40,
        optional: true,
      },
      {
        key: "buttonLink",
        label: t("Button link", "Kiungo cha kitufe"),
        kind: "link",
        scope,
        optional: true,
      },
    ],
  },
  {
    key: "banner",
    label: t("Banner photo", "Picha ya bango"),
    help: t(
      "Behind the title. Leave empty to use the site's usual photo.",
      "Nyuma ya kichwa. Acha wazi kutumia picha ya kawaida ya tovuti.",
    ),
    kind: "image",
    optional: true,
  },
  {
    key: "description",
    label: t("Description for search and sharing", "Maelezo ya utafutaji na kushirikisha"),
    help: t(
      "Shown by Google and under shared links. Leave empty to use the introduction.",
      "Huonyeshwa na Google na chini ya viungo vinavyoshirikiwa. Acha wazi kutumia utangulizi.",
    ),
    kind: "longtext",
    max: 300,
    optional: true,
  },
];

/** The whole editing form: the page's content with its address after the title. */
export const pageFormFields = (scope: SiteScope): Field[] => {
  const [title, ...rest] = pageFields(scope);
  return [title!, SLUG_FIELD, ...rest];
};

/** The saved or submitted page content if it is valid, or null. */
export function parsePageContent(scope: SiteScope, value: JsonValue | undefined) {
  const fields = pageFields(scope);
  const parsed = objectSchema(fields).safeParse(fillMissing(fields, value));
  return parsed.success ? (parsed.data as unknown as PageContent) : null;
}

/** The editing form split into the page's address and content if it is valid, or null. */
export function parsePageForm(scope: SiteScope, form: { [key: string]: JsonValue }) {
  const parsed = objectSchema(pageFormFields(scope)).safeParse(form);
  if (!parsed.success) return null;
  const { slug, ...content } = parsed.data;
  return { slug: slug as string, content };
}
