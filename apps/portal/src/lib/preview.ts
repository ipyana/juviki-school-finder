import { mediaUrlsIn, type GroupContent, type SchoolContent } from "@juviki/core/cms-types";
import {
  previewPages,
  previewSchoolContent,
  previewSections,
  type PreviewContent,
  type PreviewEdit,
} from "@juviki/core/preview";
import { ROOT_DOMAIN, type SchoolSlug } from "@juviki/core/schools";
import { PREVIEW_SLUG, type ExtraPage } from "@juviki/core/site-content/pages";
import type { SitePage, SiteSections } from "@juviki/core/site-sections";

import type { Text } from "@/lib/i18n";
import { getHiddenPhotos } from "@/lib/portal.functions";

/** Everything the preview window needs: which page to open and what to show on it. */
export interface Preview {
  url: string;
  content: PreviewContent;
  /** The photos in it that the website doesn't serve yet, by their address. */
  photos: Record<string, Blob>;
  /** Something about this preview that differs from what publishing would do. */
  note: Text | null;
}

/** A page of the public website: the live one, or the one running on this computer. */
function pageUrl(site: SchoolSlug | "group", page = ""): string {
  const { hostname, protocol } = window.location;
  const live = hostname === ROOT_DOMAIN || hostname.endsWith(`.${ROOT_DOMAIN}`);
  const origin = live
    ? `https://${site === "group" ? "" : `${site}.`}${ROOT_DOMAIN}`
    : `${protocol}//${hostname}:8080`;
  return site === "group" ? `${origin}${page || "/"}` : `${origin}/${site}${page}`;
}

/** The address of an extra page on the public website. */
export const extraPageUrl = (site: SchoolSlug | "group", slug: string) =>
  pageUrl(site, site === "group" ? `/pages/${slug}` : `/${slug}`);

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
    url: pageUrl("group"),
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
  school: SchoolSlug,
  all: SchoolContent,
  page: SitePage,
  edit: Extract<PreviewEdit, { kind: "section" }>,
  note: Text | null,
): Promise<Preview> {
  return {
    url: pageUrl(school, SECTION_PAGES[page]),
    content: { site: school, content: previewSchoolContent(all, edit) },
    photos: await loadHiddenPhotos(school, edit.content),
    note,
  };
}

/** An extra page being edited, on an address of its own: the page may not be published yet. */
export async function pagePreview(
  all: { site: "group"; content: GroupContent } | { site: SchoolSlug; content: SchoolContent },
  page: ExtraPage,
  note: Text | null,
): Promise<Preview> {
  return {
    url: extraPageUrl(all.site, PREVIEW_SLUG),
    content:
      all.site === "group"
        ? {
            site: "group",
            content: { ...all.content, pages: previewPages(all.content.pages, page) },
            page,
          }
        : {
            site: all.site,
            content: previewSchoolContent(all.content, { kind: "page", item: page }),
            page,
          },
    photos: await loadHiddenPhotos(all.site, page),
    note,
  };
}

/** Fetches the photos in some content that only the portal serves, because nothing published uses them. */
async function loadHiddenPhotos(
  scope: SchoolSlug | "group",
  content: unknown,
): Promise<Record<string, Blob>> {
  const urls = mediaUrlsIn(content);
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
  school: SchoolSlug,
  all: SchoolContent,
  edit: ItemEdit,
): Promise<Preview> {
  const content = previewSchoolContent(all, edit);
  return {
    url: pageUrl(school, ITEM_PAGES[edit.kind]),
    content: { site: school, content },
    photos: await loadHiddenPhotos(school, edit.item),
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
