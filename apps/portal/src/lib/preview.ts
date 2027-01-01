import { mediaUrlsIn, type GroupContent, type SchoolContent } from "@juviki/core/cms-types";
import {
  previewPages,
  previewSchoolContent,
  previewSections,
  type PreviewContent,
  type PreviewEdit,
} from "@juviki/core/preview";
import {
  ROOT_DOMAIN,
  schoolOrigin,
  type ManagedSchool,
  type SchoolInfo,
  type SchoolSlug,
} from "@juviki/core/schools";
import { PREVIEW_SLUG, type ExtraPage } from "@juviki/core/site-content/pages";
import { withContactPhone, type SitePage, type SiteSections } from "@juviki/core/site-sections";

import type { Text } from "@/lib/i18n";
import { getHiddenPhotos, getSitePages } from "@/lib/portal.functions";

/** Everything the preview window needs: which page to open and what to show on it. */
export interface Preview {
  url: string;
  content: PreviewContent;
  /** The photos in it that the website doesn't serve yet, by their address. */
  photos: Record<string, Blob>;
  /** Something about this preview that differs from what publishing would do. */
  note: Text | null;
}

/**
 * A page of the public website: the live one, or the one running on this computer. Null for the
 * main site.
 */
function pageUrl(school: SchoolInfo | null, page = ""): string {
  const { hostname, protocol } = window.location;
  const live = hostname === ROOT_DOMAIN || hostname.endsWith(`.${ROOT_DOMAIN}`);
  const origin = live
    ? school
      ? schoolOrigin(school)
      : `https://${ROOT_DOMAIN}`
    : `${protocol}//${hostname}:8080`;
  return school ? `${origin}/${school.slug}${page}` : `${origin}${page || "/"}`;
}

/** The address of an extra page on the public website. */
export const extraPageUrl = (school: SchoolInfo | null, slug: string) =>
  pageUrl(school, school ? `/${slug}` : `/pages/${slug}`);

/** The home page of a school's site. */
export const schoolUrl = (school: SchoolInfo) => pageUrl(school);

const SECTION_PAGES: Record<SitePage, string> = {
  home: "",
  about: "/about",
  academics: "/academics",
  apply: "/apply",
  contact: "/contact",
  menus: "",
  branding: "",
};

/** Everything previewed on one of the built-in pages by its kind. */
export type ItemEdit = Exclude<PreviewEdit, { kind: "section" } | { kind: "page" }>;

const ITEM_PAGES = {
  news: "",
  photo: "",
  staff: "/about",
  fee: "/admissions",
  admissions: "/admissions",
} as const;

export async function groupPreview(
  all: GroupContent,
  key: string,
  content: SiteSections[string]["content"],
  note: Text | null,
): Promise<Preview> {
  return {
    url: pageUrl(null),
    content: {
      site: "group",
      content: {
        sections: previewSections(all.sections, key, content),
        pages: previewPages(all.pages, null),
      },
    },
    photos: await loadHiddenPhotos("group", content),
    note,
  };
}

export async function sectionPreview(
  school: ManagedSchool,
  all: SchoolContent,
  page: SitePage,
  edit: Extract<PreviewEdit, { kind: "section" }>,
  note: Text | null,
): Promise<Preview> {
  return {
    url: pageUrl(school, SECTION_PAGES[page]),
    ...(await schoolPreview(school, previewSchoolContent(all, edit), edit.content)),
    note,
  };
}

/** An extra page being edited, on an address of its own: the page may not be published yet. */
export async function pagePreview(
  all: { school: null; content: GroupContent } | { school: ManagedSchool; content: SchoolContent },
  page: ExtraPage,
  note: Text | null,
): Promise<Preview> {
  const url = extraPageUrl(all.school, PREVIEW_SLUG);
  if (!all.school) {
    const content = { ...all.content, pages: previewPages(all.content.pages, page) };
    return {
      url,
      content: { site: "group", content, page },
      photos: await loadHiddenPhotos("group", page),
      note,
    };
  }
  const content = previewSchoolContent(all.content, { kind: "page", item: page });
  const preview = await schoolPreview(all.school, content, page);
  return { ...preview, url, content: { ...preview.content, page }, note };
}

/** A school's whole site, with changed details if it has any. */
export async function sitePreview(
  school: ManagedSchool,
  all: SchoolContent,
  note: Text | null,
): Promise<Preview> {
  // No page to edit: this only leaves out everything hidden.
  const content = previewSchoolContent(all, { kind: "section", key: "", content: null });
  return { url: pageUrl(school), ...(await schoolPreview(school, content, school)), note };
}

/** How many gallery photos the home page shows. */
const SHOWN_PHOTOS = 5;

/**
 * What the website needs to show a school with some edited content. The website serves nothing of a
 * hidden school, so then all its pages and photos come along.
 */
async function schoolPreview(
  managed: ManagedSchool,
  content: SchoolContent,
  edited: unknown,
): Promise<Pick<Preview, "content" | "photos">> {
  const { isPublished, wasPublished: _wasPublished, ...info } = managed;
  const school = withContactPhone(info, content.sections["site.contact"]?.content);
  const site = "school" as const;
  if (isPublished) {
    return {
      content: { site, school, content },
      photos: await loadHiddenPhotos(school.slug, [edited, school.imageRef]),
    };
  }
  const pages = (await getSitePages({ data: { scope: school.slug } })).filter(
    (p) => p.is_published,
  );
  const shown = { ...content, photos: content.photos.slice(0, SHOWN_PHOTOS) };
  return {
    content: { site, school, content, pages },
    photos: await loadHiddenPhotos(school.slug, [edited, school.imageRef, shown, pages]),
  };
}

/** What `getHiddenPhotos` takes at once. */
const MAX_PHOTOS = 200;

/** Fetches the photos in some content that only the portal serves, because nothing published uses them. */
async function loadHiddenPhotos(
  scope: SchoolSlug | "group",
  content: unknown,
): Promise<Record<string, Blob>> {
  const urls = mediaUrlsIn(content).slice(0, MAX_PHOTOS);
  if (urls.length === 0) return {};
  const hidden = await getHiddenPhotos({ data: { scope, urls } });
  const loaded = await Promise.all(
    hidden.map(async (url) => {
      const response = await fetch(url);
      return response.ok ? [[url, await response.blob()] as const] : [];
    }),
  );
  return Object.fromEntries(loaded.flat());
}

/** Previews a news item, fee, photo, staff profile or the admissions text being edited. */
export async function itemPreview(
  school: ManagedSchool,
  all: SchoolContent,
  edit: ItemEdit,
): Promise<Preview> {
  const content = previewSchoolContent(all, edit);
  return {
    url: pageUrl(school, ITEM_PAGES[edit.kind]),
    ...(await schoolPreview(school, content, edit.item)),
    note: itemNote(edit, content),
  };
}

function itemNote(edit: ItemEdit, content: SchoolContent): Text | null {
  if (edit.kind === "admissions") return null;
  if (!edit.item.is_published) {
    return {
      en: "This is set to hidden, so visitors won't see it until you switch on “Show on the website”.",
      sw: "Hiki kimewekwa kufichwa: wageni hawatakiona mpaka uwashe “Onyesha kwenye tovuti”.",
    };
  }
  const isEdited = (i: { id: string }) => i.id === edit.item.id;
  if (edit.kind === "news" && content.news.findIndex(isEdited) >= 3) {
    return {
      en: "The home page shows only the latest three news items, and this one is older.",
      sw: "Ukurasa wa mwanzo unaonyesha taarifa tatu za karibuni tu, na hii ni ya zamani zaidi.",
    };
  }
  if (edit.kind === "photo" && content.photos.findIndex(isEdited) >= 5) {
    return {
      en: "The home page shows only the first five photos. Give this one a smaller order number to show it.",
      sw: "Ukurasa wa mwanzo unaonyesha picha tano za kwanza tu. Ipe picha hii namba ndogo ya mpangilio ili ionekane.",
    };
  }
  return null;
}
