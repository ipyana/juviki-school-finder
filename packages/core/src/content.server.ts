import { and, asc, desc, eq, sql } from "drizzle-orm";

import { mediaUrl, type SchoolContent } from "./cms-types";

import { getDb } from "./db/client.server";
import {
  contentDrafts,
  feeItems,
  galleryPhotos,
  newsPosts,
  schoolContent,
  siteAssets,
  sitePages,
  siteSections,
  staffProfiles,
} from "./db/schema";
import type { JsonValue, Text } from "./site-content/fields";
import { parsePageContent, type ExtraPage, type PageLink } from "./site-content/pages";
import type { SiteSections } from "./site-sections";

/** Section switches and saved content for a school, or "group" for the main site. */
export async function loadSiteSections(scope: string): Promise<SiteSections> {
  const rows = await getDb()
    .select({ key: siteSections.key, enabled: siteSections.enabled, content: siteSections.content })
    .from(siteSections)
    .where(eq(siteSections.school, scope));
  const sections: SiteSections = {};
  for (const row of rows)
    sections[row.key] = { enabled: row.enabled, content: row.content ?? null };
  return sections;
}

const pageScope = (site: string) => (site === "group" ? "group" : "school");

/** One published extra page, by its address, or null. */
export async function loadPublicPage(site: string, slug: string): Promise<ExtraPage | null> {
  const [row] = await getDb()
    .select()
    .from(sitePages)
    .where(
      and(eq(sitePages.school, site), eq(sitePages.slug, slug), eq(sitePages.isPublished, true)),
    )
    .limit(1);
  const content = row && parsePageContent(pageScope(site), row.content as unknown as JsonValue);
  return content ? { ...content, id: row.id, slug: row.slug, is_published: true } : null;
}

/** Every extra page of a site, hidden ones too, for the portal. */
export async function loadAllPages(site: string): Promise<ExtraPage[]> {
  const rows = await getDb()
    .select()
    .from(sitePages)
    .where(eq(sitePages.school, site))
    .orderBy(asc(sitePages.createdAt));
  return rows.map((p) => ({
    ...p.content,
    id: p.id,
    slug: p.slug,
    is_published: p.isPublished,
  }));
}

/** The titles and addresses of a site's extra pages, which its menus need. */
export async function loadPageLinks(
  site: string,
  { includeHidden = false }: { includeHidden?: boolean } = {},
): Promise<PageLink[]> {
  const rows = await getDb()
    .select({
      id: sitePages.id,
      slug: sitePages.slug,
      title: sql<Text>`${sitePages.content} -> 'title'`,
      isPublished: sitePages.isPublished,
    })
    .from(sitePages)
    .where(
      and(eq(sitePages.school, site), includeHidden ? undefined : eq(sitePages.isPublished, true)),
    )
    .orderBy(asc(sitePages.createdAt));
  return rows.map(({ isPublished, ...p }) => ({ ...p, is_published: isPublished }));
}

/**
 * A school's editable website content. Visitors get published items only (and the latest few);
 * the staff area passes `includeHidden` to see everything.
 */
export async function loadSchoolContent(
  school: string,
  { includeHidden = false }: { includeHidden?: boolean } = {},
): Promise<SchoolContent> {
  const db = getDb();
  const published = (
    column:
      | typeof newsPosts.isPublished
      | typeof feeItems.isPublished
      | typeof galleryPhotos.isPublished
      | typeof staffProfiles.isPublished,
  ) => (includeHidden ? undefined : eq(column, true));

  const [admissions, news, fees, photos, sections, staff, pages] = await Promise.all([
    db
      .select()
      .from(schoolContent)
      .where(and(eq(schoolContent.school, school), eq(schoolContent.section, "admissions")))
      .limit(1),
    db
      .select()
      .from(newsPosts)
      .where(and(eq(newsPosts.school, school), published(newsPosts.isPublished)))
      .orderBy(desc(newsPosts.publishedOn), desc(newsPosts.createdAt))
      .limit(includeHidden ? 500 : 6),
    db
      .select()
      .from(feeItems)
      .where(and(eq(feeItems.school, school), published(feeItems.isPublished)))
      .orderBy(asc(feeItems.sortOrder), asc(feeItems.createdAt)),
    db
      .select()
      .from(galleryPhotos)
      .where(and(eq(galleryPhotos.school, school), published(galleryPhotos.isPublished)))
      .orderBy(asc(galleryPhotos.sortOrder), desc(galleryPhotos.createdAt))
      .limit(includeHidden ? 500 : 12),
    loadSiteSections(school),
    db
      .select()
      .from(staffProfiles)
      .where(and(eq(staffProfiles.school, school), published(staffProfiles.isPublished)))
      .orderBy(asc(staffProfiles.sortOrder), asc(staffProfiles.createdAt)),
    loadPageLinks(school, { includeHidden }),
  ]);

  const a = admissions[0];
  return {
    admissions: a
      ? { title_en: a.titleEn, title_sw: a.titleSw, body_en: a.bodyEn, body_sw: a.bodySw }
      : null,
    news: news.map((n) => ({
      id: n.id,
      title_en: n.titleEn,
      title_sw: n.titleSw,
      body_en: n.bodyEn,
      body_sw: n.bodySw,
      published_on: n.publishedOn,
      is_published: n.isPublished,
    })),
    fees: fees.map((f) => ({
      id: f.id,
      label_en: f.labelEn,
      label_sw: f.labelSw,
      amount: f.amount,
      details_en: f.detailsEn,
      details_sw: f.detailsSw,
      sort_order: f.sortOrder,
      is_published: f.isPublished,
    })),
    photos: photos.map((p) => ({
      id: p.id,
      storage_path: p.storagePath,
      caption_en: p.captionEn,
      caption_sw: p.captionSw,
      sort_order: p.sortOrder,
      is_published: p.isPublished,
      url: mediaUrl(p.storagePath),
    })),
    staff: staff.map((p) => ({
      id: p.id,
      name: p.name,
      role_en: p.roleEn,
      role_sw: p.roleSw,
      bio_en: p.bioEn,
      bio_sw: p.bioSw,
      photo_url: p.photoPath ? mediaUrl(p.photoPath) : null,
      sort_order: p.sortOrder,
      is_published: p.isPublished,
    })),
    pages,
    sections,
  };
}

/**
 * The uploaded photo (gallery, staff or draft) stored at `storagePath`, or null. With `publishedOnly`,
 * photos of hidden items count as missing (the public website); the portal checks roles itself.
 */
export async function findPhoto(
  storagePath: string,
  { publishedOnly }: { publishedOnly: boolean },
): Promise<{ school: string; storagePath: string; contentType: string } | null> {
  const db = getDb();
  const [photo] = await db
    .select({
      school: galleryPhotos.school,
      storagePath: galleryPhotos.storagePath,
      contentType: galleryPhotos.contentType,
    })
    .from(galleryPhotos)
    .where(
      and(
        eq(galleryPhotos.storagePath, storagePath),
        publishedOnly ? eq(galleryPhotos.isPublished, true) : undefined,
      ),
    )
    .limit(1);
  if (photo) return photo;
  // Pictures uploaded for website sections are always public.
  const [asset] = await db
    .select({
      school: siteAssets.school,
      storagePath: siteAssets.storagePath,
      contentType: siteAssets.contentType,
    })
    .from(siteAssets)
    .where(eq(siteAssets.storagePath, storagePath))
    .limit(1);
  if (asset) return asset;
  const [person] = await db
    .select({
      school: staffProfiles.school,
      photoPath: staffProfiles.photoPath,
      contentType: staffProfiles.photoContentType,
    })
    .from(staffProfiles)
    .where(
      and(
        eq(staffProfiles.photoPath, storagePath),
        publishedOnly ? eq(staffProfiles.isPublished, true) : undefined,
      ),
    )
    .limit(1);
  if (person?.photoPath) {
    return {
      school: person.school,
      storagePath: person.photoPath,
      contentType: person.contentType ?? "image/jpeg",
    };
  }
  // Photos that came with a draft are for the portal only, until the draft is published.
  if (publishedOnly) return null;
  const [draft] = await db
    .select({
      school: contentDrafts.school,
      contentType: contentDrafts.photoContentType,
    })
    .from(contentDrafts)
    .where(eq(contentDrafts.photoPath, storagePath))
    .limit(1);
  return draft
    ? { school: draft.school, storagePath, contentType: draft.contentType ?? "image/jpeg" }
    : null;
}
