/*
 * Adding, changing, publishing and deleting schools (table sites). A new school stays hidden until
 * a super admin publishes it. Callers check that the person is a super admin first.
 */
import type { ActivityAction, Change } from "@juviki/core/activity";
import { listChanges } from "@juviki/core/activity";
import { mediaUrlsIn } from "@juviki/core/cms-types";
import { getDb } from "@juviki/core/db.server";
import { siteSections, sites } from "@juviki/core/schema";
import {
  BUILT_IN_SCHOOLS,
  findSchool,
  schoolOrigin,
  SITE_CHECK,
  type ManagedSchool,
  type SchoolDetails,
} from "@juviki/core/schools";
import type { JsonValue } from "@juviki/core/site-content/fields";
import { isReservedSchoolSlug, type ChangedDetails } from "@juviki/core/site-content/school-form";
import { and, eq, isNull } from "drizzle-orm";

import { logActivity, type Actor, type Tx } from "./activity.server";
import { SaveProblem } from "./items.server";
import { usePhotos } from "./photos.server";

const t = sites;

const log = (
  tx: Tx,
  actor: Actor,
  action: ActivityAction,
  slug: string,
  name: string,
  changes?: Change[],
) =>
  logActivity(tx, actor, {
    school: slug,
    action,
    kind: "school",
    key: slug,
    label: { en: name, sw: name },
    ...(changes ? { changes } : {}),
  });

/** The school's row, locked until the transaction ends, with its details. */
async function lockSchool(tx: Tx, slug: string) {
  const [row] = await tx.select().from(t).where(eq(t.slug, slug)).for("update");
  const details: SchoolDetails | undefined =
    row?.details ?? findSchool(BUILT_IN_SCHOOLS, slug) ?? undefined;
  // The main site has a row too, but no details.
  if (!row || !details) throw new SaveProblem("not-found");
  return { row, details };
}

/** Adds a school, hidden, at an address no other school has. */
export async function addSchool(actor: Actor, slug: string, details: SchoolDetails) {
  if (isReservedSchoolSlug(slug)) throw new SaveProblem("address-taken");
  await getDb().transaction(async (tx) => {
    const added = await tx
      .insert(t)
      .values({ slug, details })
      .onConflictDoNothing()
      .returning({ slug: t.slug });
    if (added.length === 0) throw new SaveProblem("address-taken");
    await log(tx, actor, "school_added", slug, details.name);
  });
}

/** Changes a school's details; visitors see them at once if it is published. */
export async function changeSchool(actor: Actor, slug: string, changed: ChangedDetails) {
  await getDb().transaction(async (tx) => {
    const { row, details: before } = await lockSchool(tx, slug);
    await usePhotos(tx, slug, mediaUrlsIn(changed));
    const { phone, email, address } = before;
    const details: SchoolDetails = { ...changed, phone, email, address };
    const changes = listChanges(onlyDetails(before), onlyDetails(details));
    if (changes.length === 0) return;
    await tx.update(t).set({ details }).where(eq(t.slug, row.slug));
    await log(tx, actor, "school_changed", slug, details.name, changes);
  });
}

/** The built-in schools' facts hold their address and setup too; those aren't details. */
function onlyDetails(school: SchoolDetails): JsonValue {
  const { name, shortName, town, region, tagline, intro, color, imageRef } = school;
  return { name, shortName, town, region, tagline, intro, color, imageRef };
}

/** Shows a school's site to visitors, or hides all of it. */
export async function setSchoolPublished(actor: Actor, slug: string, publish: boolean) {
  await getDb().transaction(async (tx) => {
    const { row, details } = await lockSchool(tx, slug);
    if (row.isPublished === publish) return;
    await tx
      .update(t)
      .set({
        isPublished: publish,
        ...(publish && !row.publishedAt ? { publishedAt: new Date() } : {}),
      })
      .where(eq(t.slug, slug));
    await log(tx, actor, publish ? "school_published" : "school_hidden", slug, details.name);
  });
}

/** Whether <slug>.juvikischools.ac.tz opens the website: DNS, certificate and proxy all work. */
async function ownAddressWorks(school: Pick<ManagedSchool, "slug">): Promise<boolean> {
  try {
    const url = `${schoolOrigin({ slug: school.slug, ownAddress: true })}/site-check`;
    const response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(10_000) });
    return response.ok && (await response.text()).trim() === SITE_CHECK;
  } catch (error) {
    console.warn(`The address of ${school.slug} doesn't work yet`, error);
    return false;
  }
}

/** Moves a school's site to its own address once that works, or back to the main site's. */
export async function setOwnAddress(actor: Actor, slug: string, own: boolean) {
  // The first two schools' links have always used their own addresses.
  if (findSchool(BUILT_IN_SCHOOLS, slug)) throw new Error("This school's address is fixed");
  if (own && !(await ownAddressWorks({ slug }))) throw new SaveProblem("address-not-ready");
  await getDb().transaction(async (tx) => {
    const { row, details } = await lockSchool(tx, slug);
    if (row.ownAddress === own) return;
    await tx.update(t).set({ ownAddress: own }).where(eq(t.slug, slug));
    await log(tx, actor, "school_changed", slug, details.name, [
      { path: ["ownAddress"], before: String(row.ownAddress), after: String(own) },
    ]);
  });
}

/** Postgres refusing to delete a row others point at. */
const isStillReferenced = (error: unknown): boolean =>
  error instanceof Error &&
  ((error as { code?: unknown }).code === "23503" || isStillReferenced(error.cause));

/** Deletes a school added by mistake: one that was never published and has nothing in it. */
export async function deleteSchool(actor: Actor, slug: string) {
  try {
    await getDb().transaction(async (tx) => {
      const { row, details } = await lockSchool(tx, slug);
      if (row.publishedAt) throw new SaveProblem("school-in-use");
      // A switch someone tried leaves an empty row behind.
      await tx
        .delete(siteSections)
        .where(and(eq(siteSections.school, slug), isNull(siteSections.content)));
      await tx.delete(t).where(eq(t.slug, slug));
      await log(tx, actor, "school_deleted", slug, details.name);
    });
  } catch (error) {
    if (isStillReferenced(error)) throw new SaveProblem("school-in-use");
    throw error;
  }
}
