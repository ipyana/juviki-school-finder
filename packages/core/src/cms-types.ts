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

export interface SchoolContent {
  admissions: AdmissionsText | null;
  news: NewsItem[];
  fees: FeeEntry[];
  photos: PhotoItem[];
  /** On/off switches and saved wording, by section key. */
  sections: SiteSections;
}

export const EMPTY_CONTENT: SchoolContent = {
  admissions: null,
  news: [],
  fees: [],
  photos: [],
  sections: {},
};

export function mediaUrl(storagePath: string): string {
  return `/media/${storagePath.split("/").map(encodeURIComponent).join("/")}`;
}
