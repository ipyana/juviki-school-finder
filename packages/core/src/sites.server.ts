/* Reading the schools from the `sites` table. */
import { and, asc, eq, inArray, ne } from "drizzle-orm";

import { getDb } from "./db/client.server";
import { siteSections, sites } from "./db/schema";
import { BUILT_IN_SCHOOLS, findSchool, type ManagedSchool, type SchoolInfo } from "./schools";
import { withContactPhone } from "./site-content/sections";

type SiteRow = typeof sites.$inferSelect;

/** Null for the main site, which isn't a school. */
function toSchool(row: SiteRow): ManagedSchool | null {
  const builtIn = findSchool(BUILT_IN_SCHOOLS, row.slug);
  const details = row.details ?? builtIn;
  if (!details) return null;
  return {
    ...details,
    slug: row.slug,
    ownAddress: row.ownAddress,
    isPublished: row.isPublished,
    wasPublished: row.publishedAt !== null,
  };
}

const read = async (where: Parameters<typeof and>[0]) =>
  (
    await getDb()
      .select()
      .from(sites)
      .where(and(ne(sites.slug, "group"), where))
      .orderBy(asc(sites.position))
  ).flatMap((row) => toSchool(row) ?? []);

/** Every school, hidden ones too: for the portal only. */
export const loadManagedSchools = (): Promise<ManagedSchool[]> => read(undefined);

const forVisitors = ({
  isPublished: _isPublished,
  wasPublished: _wasPublished,
  ...school
}: ManagedSchool): SchoolInfo => school;

/** The schools visitors can see, in the order they were added. */
export const loadPublicSchools = async (): Promise<SchoolInfo[]> => {
  const schools = (await read(eq(sites.isPublished, true))).map(forVisitors);
  const saved = await getDb()
    .select({ school: siteSections.school, content: siteSections.content })
    .from(siteSections)
    .where(
      and(
        eq(siteSections.key, "site.contact"),
        inArray(
          siteSections.school,
          schools.map((s) => s.slug),
        ),
      ),
    );
  const contact = new Map(saved.map((row) => [row.school, row.content]));
  return schools.map((s) => withContactPhone(s, contact.get(s.slug)));
};

/** Whether visitors can see this site; the main one always. */
export async function isSitePublic(slug: string): Promise<boolean> {
  const [row] = await getDb()
    .select({ isPublished: sites.isPublished })
    .from(sites)
    .where(eq(sites.slug, slug))
    .limit(1);
  return row?.isPublished ?? false;
}

/** One school, hidden or not: for the portal only. */
export const loadManagedSchool = async (slug: string): Promise<ManagedSchool | null> =>
  (await read(eq(sites.slug, slug)))[0] ?? null;
