import type { SchoolContent } from "@juviki/core/cms-types";
import {
  PREVIEW_PHOTO,
  previewSchoolContent,
  previewSections,
  type PreviewContent,
  type PreviewEdit,
} from "@juviki/core/preview";
import { ROOT_DOMAIN, type SchoolSlug } from "@juviki/core/schools";
import type { SitePage, SiteSections } from "@juviki/core/site-sections";

import type { Text } from "@/lib/i18n";

/** Everything the preview window needs: which page to open and what to show on it. */
export interface Preview {
  url: string;
  content: PreviewContent;
  photo: Blob | null;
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
  return site === "group" ? `${origin}/` : `${origin}/${site}${page}`;
}

const SECTION_PAGES: Record<SitePage, string> = {
  home: "",
  about: "/about",
  academics: "/academics",
  contact: "/contact",
  branding: "",
};

const ITEM_PAGES = {
  news: "",
  photo: "",
  staff: "/about",
  fee: "/admissions",
  admissions: "/admissions",
} as const;

export function groupPreview(
  sections: SiteSections,
  key: string,
  content: SiteSections[string]["content"],
  note: Text | null,
): Preview {
  return {
    url: pageUrl("group"),
    content: { site: "group", sections: previewSections(sections, key, content) },
    photo: null,
    note,
  };
}

export function sectionPreview(
  school: SchoolSlug,
  all: SchoolContent,
  page: SitePage,
  edit: Extract<PreviewEdit, { kind: "section" }>,
  note: Text | null,
): Preview {
  return {
    url: pageUrl(school, SECTION_PAGES[page]),
    content: { site: school, content: previewSchoolContent(all, edit) },
    photo: null,
    note,
  };
}

/** The photo itself, since the website can't load one that isn't published. */
async function loadPhoto(file: File | null, url: string | null): Promise<Blob | null> {
  if (file) return file;
  if (!url) return null;
  const response = await fetch(url);
  return response.ok ? response.blob() : null;
}

/** Previews a news item, fee, photo, staff profile or the admissions text being edited. */
export async function itemPreview(
  school: SchoolSlug,
  all: SchoolContent,
  edit: Exclude<PreviewEdit, { kind: "section" }>,
  file: File | null = null,
): Promise<Preview> {
  let photo: Blob | null = null;
  let shown = edit;
  if (edit.kind === "photo") {
    photo = await loadPhoto(file, edit.item.url);
    shown = { ...edit, item: { ...edit.item, url: PREVIEW_PHOTO } };
  } else if (edit.kind === "staff") {
    photo = await loadPhoto(file, edit.item.photo_url);
    shown = { ...edit, item: { ...edit.item, photo_url: photo ? PREVIEW_PHOTO : null } };
  }
  const content = previewSchoolContent(all, shown);
  return {
    url: pageUrl(school, ITEM_PAGES[edit.kind]),
    content: { site: school, content },
    photo,
    note: itemNote(edit, content),
  };
}

function itemNote(
  edit: Exclude<PreviewEdit, { kind: "section" }>,
  content: SchoolContent,
): Text | null {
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
