import { and, asc, desc, eq, sql } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

import { mediaPath, mediaUrl, type SchoolContent } from "./cms-types";

import { getDb, type Db } from "./db/client.server";
import {
  feeItems,
  galleryPhotos,
  newsPosts,
  schoolContent,
  siteAssets,
  sitePages,
  sites,
  siteSections,
  staffProfiles,
} from "./db/schema";
import type { JsonValue, Text } from "./site-content/fields";
import { parsePageContent, type ExtraPage, type PageLink } from "./site-content/pages";
import { sectionDef, type SiteSections } from "./site-sections";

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

/** Something that shows a library photo. */
export interface PhotoUse {
  storagePath: string;
  kind: "section" | "page" | "photo" | "staff" | "school";
  /** The section's key, the item's id, or the school's slug. */
  key: string;
  school: string;
  /** What the item is called; a section has its name in SITE_SECTIONS. */
  label: Text;
  /** Visitors can see the item, so they may load the photo. */
  isPublic: boolean;
}

/** The uploaded photos' addresses inside a jsonb column, one row (`m`) each. */
export const mediaUrlsSql = (content: AnyPgColumn) =>
  sql`regexp_matches(${content}::text, '"(/media/[^"]+)"', 'g') as m`;

/**
 * Where the website's own rows, hidden items too but not drafts, use a library photo: one photo, or
 * every photo without `storagePath`.
 *
 * A switched-off section still counts as public: other pages can show its pictures (Academics shows
 * the home page's programme photos). Nothing on the site of a hidden school is public.
 */
export async function livePhotoUses(
  db: Pick<Db, "execute">,
  storagePath?: string,
): Promise<PhotoUse[]> {
  const url = storagePath === undefined ? null : mediaUrl(storagePath);
  const mentions = (content: AnyPgColumn) =>
    url === null ? sql`true` : sql`strpos(${content}::text, ${`"${url}"`}) > 0`;
  const is = (column: AnyPgColumn) =>
    storagePath === undefined ? sql`${column} is not null` : sql`${column} = ${storagePath}`;
  const g = galleryPhotos;
  const p = staffProfiles;
  const rows = await db.execute<{
    kind: PhotoUse["kind"];
    key: string;
    school: string;
    label: Text;
    is_public: boolean;
    path: string | null;
    url: string | null;
  }>(sql`
    with uses as (
    select 'photo' as kind, ${g.id}::text as key, ${g.school} as school,
      jsonb_build_object('en', ${g.captionEn}, 'sw', ${g.captionSw}) as label,
      ${g.isPublished} as is_public, ${g.storagePath} as path, null as url
    from ${g} where ${is(g.storagePath)}
    union all
    select 'staff', ${p.id}::text, ${p.school},
      jsonb_build_object('en', ${p.name}, 'sw', ${p.name}), ${p.isPublished}, ${p.photoPath}, null
    from ${p} where ${is(p.photoPath)}
    union all
    select distinct 'section', ${siteSections.key}, ${siteSections.school},
      '{"en": "", "sw": ""}'::jsonb, true, null, m[1]
    from ${siteSections} cross join lateral ${mediaUrlsSql(siteSections.content)}
    where ${mentions(siteSections.content)}
    union all
    select distinct 'page', ${sitePages.id}::text, ${sitePages.school},
      ${sitePages.content} -> 'title', ${sitePages.isPublished}, null, m[1]
    from ${sitePages} cross join lateral ${mediaUrlsSql(sitePages.content)}
    where ${mentions(sitePages.content)}
    union all
    select 'school', ${sites.slug}, ${sites.slug}, jsonb_build_object(
      'en', ${sites.details} ->> 'name', 'sw', ${sites.details} ->> 'name'), true, null, m[1]
    from ${sites} cross join lateral ${mediaUrlsSql(sites.details)}
    where ${mentions(sites.details)}
    )
    select uses.kind, uses.key, uses.school, uses.label, uses.path, uses.url,
      uses.is_public and ${sites.isPublished} as is_public
    from uses join ${sites} on ${sites.slug} = uses.school
  `);
  return rows.flatMap((r) => {
    const path = r.path ?? mediaPath(r.url ?? "");
    if (path === null || (storagePath !== undefined && path !== storagePath)) return [];
    const label =
      r.kind === "section" ? (sectionDef(r.key)?.name ?? { en: r.key, sw: r.key }) : r.label;
    const { kind, key, school } = r;
    return [{ storagePath: path, kind, key, school, label, isPublic: r.is_public }];
  });
}

/**
 * The library photo stored at `storagePath`, or null. With `publishedOnly` (the public website), a
 * photo that no published content uses counts as missing; the portal checks roles itself.
 */
export async function findPhoto(
  storagePath: string,
  { publishedOnly }: { publishedOnly: boolean },
): Promise<{ school: string; storagePath: string; contentType: string } | null> {
  const db = getDb();
  const [photo] = await db
    .select({
      school: siteAssets.school,
      storagePath: siteAssets.storagePath,
      contentType: siteAssets.contentType,
    })
    .from(siteAssets)
    .where(eq(siteAssets.storagePath, storagePath))
    .limit(1);
  if (!photo) return null;
  if (publishedOnly && !(await livePhotoUses(db, storagePath)).some((u) => u.isPublic)) return null;
  return photo;
}
