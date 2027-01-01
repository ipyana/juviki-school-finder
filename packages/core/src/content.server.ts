import { and, asc, desc, eq } from "drizzle-orm";

import { mediaUrl, type SchoolContent } from "./cms-types";

import { getDb } from "./db/client.server";
import { feeItems, galleryPhotos, newsPosts, schoolContent, siteSections } from "./db/schema";
import type { SiteSections } from "./site-sections";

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
      typeof newsPosts.isPublished | typeof feeItems.isPublished | typeof galleryPhotos.isPublished,
  ) => (includeHidden ? undefined : eq(column, true));

  const [admissions, news, fees, photos, sectionRows] = await Promise.all([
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
    db
      .select({
        key: siteSections.key,
        enabled: siteSections.enabled,
        content: siteSections.content,
      })
      .from(siteSections)
      .where(eq(siteSections.school, school)),
  ]);

  const sections: SiteSections = {};
  for (const row of sectionRows)
    sections[row.key] = { enabled: row.enabled, content: row.content ?? null };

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
    sections,
  };
}

/**
 * The gallery photo stored at `storagePath`, or null. With `publishedOnly`, hidden photos count
 * as missing (the public website); the portal checks the person's role itself.
 */
export async function findPhoto(
  storagePath: string,
  { publishedOnly }: { publishedOnly: boolean },
) {
  const [photo] = await getDb()
    .select()
    .from(galleryPhotos)
    .where(
      and(
        eq(galleryPhotos.storagePath, storagePath),
        publishedOnly ? eq(galleryPhotos.isPublished, true) : undefined,
      ),
    )
    .limit(1);
  return photo ?? null;
}
