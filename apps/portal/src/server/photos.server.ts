/*
 * The photo library: every photo uploaded to one site, kept until someone takes it out. Anything
 * that shows a photo points at the library, so saving checks the photo is there (`usePhotos`) and
 * removing one checks nothing shows it. Callers check the person's role first.
 */
import type { ActivityKind, DraftKind } from "@juviki/core/activity";
import { mediaPath, mediaUrl } from "@juviki/core/cms-types";
import { livePhotoUses, mediaUrlsSql } from "@juviki/core/content.server";
import { getDb } from "@juviki/core/db.server";
import { contentDrafts, sectionVersions, siteAssets, users } from "@juviki/core/schema";
import type { JsonValue, Text } from "@juviki/core/site-content/fields";
import { removeUpload, saveUpload } from "@juviki/core/storage.server";
import { and, asc, desc, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";

import { logActivity, type Actor, type Tx } from "./activity.server";
import { itemLabel, SaveProblem } from "./items.server";

const t = siteAssets;

/** Somewhere a photo is used, as the library lists it. */
export interface LibraryUse {
  kind: ActivityKind;
  school: string;
  label: Text;
  /** Visitors see it there; otherwise it is hidden or a draft. */
  isPublic: boolean;
  isDraft: boolean;
}

/** Everything that stops a photo from being removed, by the photo's path. */
async function usesByPath(db: Pick<Tx, "execute" | "select">): Promise<Map<string, LibraryUse[]>> {
  const uses = new Map<string, LibraryUse[]>();
  const add = (path: string | null, use: LibraryUse) => {
    if (path !== null) uses.set(path, [...(uses.get(path) ?? []), use]);
  };
  for (const { storagePath, kind, school, label, isPublic } of await livePhotoUses(db)) {
    add(storagePath, { kind, school, label, isPublic, isDraft: false });
  }
  const d = contentDrafts;
  const drafts = await db.execute<{
    kind: DraftKind;
    key: string;
    school: string;
    data: { [key: string]: JsonValue };
    path: string | null;
    url: string | null;
  }>(sql`
    select ${d.kind} as kind, ${d.key} as key, ${d.school} as school, ${d.data} as data,
      ${d.photoPath} as path, null as url
    from ${d} where ${d.photoPath} is not null
    union all
    select ${d.kind}, ${d.key}, ${d.school}, ${d.data}, null, m[1]
    from ${d} cross join lateral ${mediaUrlsSql(d.data)}
  `);
  const seen = new Set<string>();
  for (const { kind, key, school, data, path, url } of drafts) {
    const photo = path ?? mediaPath(url ?? "");
    const once = `${photo} ${school} ${kind} ${key}`;
    if (seen.has(once)) continue;
    seen.add(once);
    const label = itemLabel(kind, key, data);
    add(photo, { kind, school, label, isPublic: false, isDraft: true });
  }
  return uses;
}

/** The library of one site, newest first. */
export async function listLibrary(school: string) {
  const db = getDb();
  const [photos, uses] = await Promise.all([
    db
      .select({
        id: t.id,
        storagePath: t.storagePath,
        name: t.name,
        uploadedBy: users.name,
        createdAt: t.createdAt,
      })
      .from(t)
      .leftJoin(users, eq(users.id, t.uploadedBy))
      .where(and(eq(t.school, school), isNull(t.removedAt)))
      .orderBy(desc(t.createdAt), desc(t.id)),
    usesByPath(db),
  ]);
  return photos.map((p) => ({
    id: p.id,
    url: mediaUrl(p.storagePath),
    name: p.name,
    uploaded_by: p.uploadedBy,
    created_at: p.createdAt.toISOString(),
    uses: uses.get(p.storagePath) ?? [],
  }));
}

const labelOf = (name: string): Text => ({ en: name || "Untitled", sw: name || "Bila jina" });

/** Puts an uploaded file, already checked, in a site's library and returns its address. */
export async function addPhoto(
  actor: Actor,
  input: {
    school: string;
    name: string;
    bytes: Uint8Array;
    contentType: string;
    extension: string;
  },
): Promise<string> {
  const { school, name, bytes, contentType, extension } = input;
  const storagePath = `${school}/library/${crypto.randomUUID()}.${extension}`;
  await saveUpload(storagePath, bytes);
  try {
    await getDb().transaction(async (tx) => {
      const [added] = await tx
        .insert(t)
        .values({ school, storagePath, contentType, name, uploadedBy: actor.id })
        .returning({ id: t.id });
      await logActivity(tx, actor, {
        school,
        action: "photo_added",
        kind: "library_photo",
        key: added!.id,
        label: labelOf(name),
      });
    });
  } catch (error) {
    await removeUpload(storagePath);
    throw error;
  }
  return mediaUrl(storagePath);
}

/** The photo, locked until the transaction ends, so nothing can start using it meanwhile. */
async function lockPhoto(tx: Tx, input: { school: string; id: string }) {
  const [photo] = await tx
    .select()
    .from(t)
    .where(and(eq(t.id, input.id), eq(t.school, input.school), isNull(t.removedAt)))
    .for("update");
  if (!photo) throw new SaveProblem("not-found");
  return photo;
}

export async function renamePhoto(
  actor: Actor,
  input: { school: string; id: string; name: string },
) {
  await getDb().transaction(async (tx) => {
    const photo = await lockPhoto(tx, input);
    if (photo.name === input.name) return;
    await tx.update(t).set({ name: input.name }).where(eq(t.id, photo.id));
    await logActivity(tx, actor, {
      school: photo.school,
      action: "photo_renamed",
      kind: "library_photo",
      key: photo.id,
      label: labelOf(input.name),
      changes: [{ path: ["name"], before: photo.name || null, after: input.name || null }],
    });
  });
}

/**
 * Takes a photo out of the library, unless the website or a draft uses it. The file is deleted too,
 * except when an earlier version shows it: then it stays, so that version still opens complete.
 */
export async function removePhoto(actor: Actor, input: { school: string; id: string }) {
  const unused = await getDb().transaction(async (tx) => {
    const photo = await lockPhoto(tx, input);
    if ((await usesByPath(tx)).has(photo.storagePath)) throw new SaveProblem("photo-in-use");
    const [version] = await tx
      .select({ id: sectionVersions.id })
      .from(sectionVersions)
      .where(
        sql`strpos(${sectionVersions.content}::text, ${`"${mediaUrl(photo.storagePath)}"`}) > 0`,
      )
      .limit(1);
    if (version) await tx.update(t).set({ removedAt: new Date() }).where(eq(t.id, photo.id));
    else await tx.delete(t).where(eq(t.id, photo.id));
    await logActivity(tx, actor, {
      school: photo.school,
      action: "photo_removed",
      kind: "library_photo",
      key: photo.id,
      label: labelOf(photo.name),
    });
    return version ? null : photo.storagePath;
  });
  if (unused) {
    await removeUpload(unused).catch((error: unknown) =>
      console.warn("Uploaded file cleanup needs attention", error),
    );
  }
}

/**
 * Checks that `school` may show the photos at `urls`, and holds them so nobody can remove them
 * before the transaction ends. A school uses its own photos; the main site may use every school's.
 * A photo that was removed but is used again, from an earlier version, returns to the library.
 */
export async function usePhotos(tx: Tx, school: string, urls: string[]) {
  const paths = [...new Set(urls.map(mediaPath))];
  const wanted = paths.filter((p) => p !== null);
  if (paths.length === 0) return new Map<string, string>();
  const found = await tx
    .select({ path: t.storagePath, contentType: t.contentType, removedAt: t.removedAt })
    .from(t)
    .where(
      and(inArray(t.storagePath, wanted), school === "group" ? undefined : eq(t.school, school)),
    )
    .orderBy(asc(t.id))
    .for("no key update");
  if (found.length !== paths.length) throw new SaveProblem("photo-missing");
  if (found.some((p) => p.removedAt)) {
    await tx
      .update(t)
      .set({ removedAt: null })
      .where(and(inArray(t.storagePath, wanted), isNotNull(t.removedAt)));
  }
  return new Map(found.map((p) => [p.path, p.contentType]));
}

/** Those of `urls` the website doesn't serve, so a preview has to bring them along. */
export async function hiddenPhotos(urls: string[]): Promise<string[]> {
  const hidden: string[] = [];
  for (const url of urls) {
    const path = mediaPath(url);
    if (path === null) continue;
    const uses = await livePhotoUses(getDb(), path);
    if (!uses.some((u) => u.isPublic)) hidden.push(url);
  }
  return hidden;
}
