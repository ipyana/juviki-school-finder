/*
 * Previewing a draft on the real page. The portal opens the website in a frame and hands the
 * content over in the browser (postMessage); the website's server never sees or serves a draft,
 * so only someone signed in to the portal, with that draft open, can preview it.
 */
import type {
  AdmissionsText,
  FeeEntry,
  GroupContent,
  NewsItem,
  PhotoItem,
  SchoolContent,
  StaffItem,
} from "./cms-types";
import type { SchoolInfo } from "./schools";
import type { ExtraPage, PageLink } from "./site-content/pages";
import type { SiteSections } from "./site-sections";

/** Website to portal: the page is open and can take the content. */
export const PREVIEW_READY = "juviki-preview-ready";
/** Portal to website: show this instead of the published content. */
export const PREVIEW_CONTENT = "juviki-preview-content";

export type PreviewContent = (
  | { site: "group"; content: GroupContent }
  /** The school comes along because the website doesn't know a school that is still hidden. */
  | { site: "school"; school: SchoolInfo; content: SchoolContent }
) & {
  /** The extra page being edited, shown at the site's PREVIEW_SLUG address. */
  page?: ExtraPage;
  /** A hidden school's published extra pages, which the website doesn't serve. */
  pages?: ExtraPage[];
};

export interface PreviewMessage {
  type: typeof PREVIEW_CONTENT;
  preview: PreviewContent;
  /** Photos in the content that visitors can't load yet, by their address. */
  photos: Record<string, Blob>;
}

export type PreviewEdit =
  | { kind: "section"; key: string; content: SiteSections[string]["content"] }
  | { kind: "admissions"; item: AdmissionsText }
  | { kind: "news"; item: NewsItem }
  | { kind: "fee"; item: FeeEntry }
  | { kind: "photo"; item: PhotoItem }
  | { kind: "staff"; item: StaffItem }
  | { kind: "page"; item: ExtraPage };

/** The edited section switched on with its new content, among the saved ones. */
export function previewSections(
  sections: SiteSections,
  key: string,
  content: SiteSections[string]["content"],
): SiteSections {
  return { ...sections, [key]: { enabled: true, content } };
}

/** Replaces the edited item, or adds it, and leaves out everything hidden. */
function place<T extends { id: string; is_published: boolean }>(
  items: T[],
  edited: T | null,
  addTo: "start" | "end",
): T[] {
  if (!edited) return items.filter((i) => i.is_published);
  const shown = { ...edited, is_published: true };
  if (items.some((i) => i.id === edited.id)) {
    return items.map((i) => (i.id === edited.id ? shown : i)).filter((i) => i.is_published);
  }
  const others = items.filter((i) => i.is_published);
  return addTo === "start" ? [shown, ...others] : [...others, shown];
}

const pageLink = ({ id, slug, title, is_published }: ExtraPage): PageLink => ({
  id,
  slug,
  title,
  is_published,
});

/** The extra pages visitors would see in menus, with the one being edited among them. */
export const previewPages = (all: PageLink[], edited: ExtraPage | null): PageLink[] =>
  place(all, edited && pageLink(edited), "end");

/**
 * What visitors would see if `edit` were published: the school's published content with that one
 * change, in the order `loadSchoolContent` gives it. `all` includes hidden items.
 */
export function previewSchoolContent(all: SchoolContent, edit: PreviewEdit): SchoolContent {
  const byOrder = (a: { sort_order: number }, b: { sort_order: number }) =>
    a.sort_order - b.sort_order;
  return {
    admissions: edit.kind === "admissions" ? edit.item : all.admissions,
    news: place(all.news, edit.kind === "news" ? edit.item : null, "start").sort((a, b) =>
      b.published_on.localeCompare(a.published_on),
    ),
    fees: place(all.fees, edit.kind === "fee" ? edit.item : null, "end").sort(byOrder),
    photos: place(all.photos, edit.kind === "photo" ? edit.item : null, "start").sort(byOrder),
    staff: place(all.staff, edit.kind === "staff" ? edit.item : null, "end").sort(byOrder),
    pages: previewPages(all.pages, edit.kind === "page" ? edit.item : null),
    sections:
      edit.kind === "section"
        ? previewSections(all.sections, edit.key, edit.content)
        : all.sections,
  };
}
