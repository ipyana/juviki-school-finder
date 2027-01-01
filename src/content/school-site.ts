/*
 * Each school site's content: the built-in version (in @juviki/core) with whatever staff saved
 * in the portal applied on top, and picture names turned into real addresses.
 */
import { getSchoolDefaults } from "@juviki/core/site-content/school-defaults";
import { applySections, type SiteSections } from "@juviki/core/site-sections";

import type { School } from "@/lib/schools";

import { resolveImages } from "./images";

export type {
  ContentPhoto,
  GalleryPhoto,
  HeroSlide,
  IconKey,
  NewsItem,
  SchoolSiteContent,
} from "@juviki/core/site-content/school-defaults";

export function getSchoolSiteContent(school: School, sections: SiteSections = {}) {
  return resolveImages(applySections(getSchoolDefaults(school), sections, "school"));
}
