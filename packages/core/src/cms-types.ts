import type { PageLink } from "./site-content/pages";
import type { SiteSections } from "./site-sections";

/** Website content rows as the pages and the staff area use them. */
export interface AdmissionsText {
  title_en: string;
  title_sw: string;
  body_en: string;
  body_sw: string;
}

export interface NewsItem {
  id: string;
  title_en: string;
  title_sw: string;
  body_en: string;
  body_sw: string;
  published_on: string;
  is_published: boolean;
}

export interface FeeEntry {
  id: string;
  label_en: string;
  label_sw: string;
  amount: number;
  details_en: string;
  details_sw: string;
  sort_order: number;
  is_published: boolean;
}

export interface PhotoItem {
  id: string;
  storage_path: string;
  caption_en: string;
  caption_sw: string;
  sort_order: number;
  is_published: boolean;
  /** Address the photo is served from, e.g. "/media/riverside/<id>-sports.jpg". */
  url: string;
}

export interface StaffItem {
  id: string;
  name: string;
  role_en: string;
  role_sw: string;
  bio_en: string;
  bio_sw: string;
  /** Address the photo is served from, or null for no photo. */
  photo_url: string | null;
  sort_order: number;
  is_published: boolean;
}

export interface SchoolContent {
  admissions: AdmissionsText | null;
  news: NewsItem[];
  fees: FeeEntry[];
  photos: PhotoItem[];
  staff: StaffItem[];
  /** Extra pages, by title and address only. */
  pages: PageLink[];
  /** On/off switches and saved wording, by section key. */
  sections: SiteSections;
}

export const EMPTY_CONTENT: SchoolContent = {
  admissions: null,
  news: [],
  fees: [],
  photos: [],
  staff: [],
  pages: [],
  sections: {},
};

/** What the main JUVIKI Schools site's pages need. */
export interface GroupContent {
  sections: SiteSections;
  pages: PageLink[];
}

export function mediaUrl(storagePath: string): string {
  return `/media/${storagePath.split("/").map(encodeURIComponent).join("/")}`;
}

/** The library photo an address made by `mediaUrl` points at, or null for anything else. */
export function mediaPath(url: string): string | null {
  if (!url.startsWith("/media/")) return null;
  try {
    return url.slice("/media/".length).split("/").map(decodeURIComponent).join("/");
  } catch {
    return null;
  }
}

/** The addresses of every uploaded photo in some content, however deep. */
export function mediaUrlsIn(value: unknown): string[] {
  const found = new Set<string>();
  const look = (v: unknown) => {
    if (typeof v === "string") {
      if (v.startsWith("/media/")) found.add(v);
    } else if (v && typeof v === "object") {
      Object.values(v).forEach(look);
    }
  };
  look(value);
  return [...found];
}
