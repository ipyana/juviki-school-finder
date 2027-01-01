/*
 * Saving website content, as a draft or for real. Every save works the same way, in one
 * transaction: check nobody else changed the draft, write the draft or the live row, and add a
 * line to the activity log. Callers check the person's role first.
 */
import { listChanges, type DraftKind } from "@juviki/core/activity";
import { mediaPath, mediaUrl, mediaUrlsIn } from "@juviki/core/cms-types";
import { getDb } from "@juviki/core/db.server";
import {
  contentDrafts,
  feeItems,
  galleryPhotos,
  newsPosts,
  schoolContent,
  sectionVersions,
  sitePages,
  siteSections,
  staffProfiles,
  type ContentDraft,
} from "@juviki/core/schema";
import type { JsonValue, Text } from "@juviki/core/site-content/fields";
import { GROUP_DEFAULTS } from "@juviki/core/site-content/group-defaults";
import { extraPageLink } from "@juviki/core/site-content/links";
import { getSchoolDefaults } from "@juviki/core/site-content/school-defaults";
import { loadManagedSchool } from "@juviki/core/sites.server";
import { currentSectionContent, type SectionDef } from "@juviki/core/site-sections";
import { and, desc, eq, ne } from "drizzle-orm";

import { logActivity, type Actor, type Tx } from "./activity.server";
import { ADMISSIONS_LABEL, itemLabel, SaveProblem } from "./items.server";
import { usePhotos } from "./photos.server";

type FormValues = { [key: string]: JsonValue };

interface DraftRef {
  school: string;
  kind: DraftKind;
  key: string;
}

const draftWhere = (ref: DraftRef) =>
  and(
    eq(contentDrafts.school, ref.school),
    eq(contentDrafts.kind, ref.kind),
    eq(contentDrafts.key, ref.key),
  );

/** The item's draft, locked until the transaction ends; refuses when it isn't the one `seen`. */
async function openDraft(tx: Tx, ref: DraftRef, seen: string | null) {
  const [draft] = await tx.select().from(contentDrafts).where(draftWhere(ref)).for("update");
  if ((draft?.revision ?? null) !== seen) throw new SaveProblem("draft-changed");
  return draft ?? null;
}

interface StoredPhoto {
  path: string;
  contentType: string;
}

async function writeDraft(
  tx: Tx,
  actor: Actor,
  ref: DraftRef,
  current: ContentDraft | null,
  input: { data: FormValues; label: Text; photo?: StoredPhoto | null },
) {
  const values = {
    data: input.data,
    photoPath: input.photo?.path ?? null,
    photoContentType: input.photo?.contentType ?? null,
    revision: crypto.randomUUID(),
    updatedBy: actor.id,
    updatedByName: actor.name || actor.email,
  };
  if (current) {
    await tx.update(contentDrafts).set(values).where(eq(contentDrafts.id, current.id));
  } else {
    const added = await tx
      .insert(contentDrafts)
      .values({ ...ref, ...values })
      .onConflictDoNothing()
      .returning({ id: contentDrafts.id });
    // Someone else started a draft of the same item at the same moment.
    if (added.length === 0) throw new SaveProblem("draft-changed");
  }
  await logActivity(tx, actor, { ...ref, action: "draft_saved", label: input.label });
}

async function removeDraft(tx: Tx, draft: ContentDraft | null) {
  if (draft) await tx.delete(contentDrafts).where(eq(contentDrafts.id, draft.id));
}

/** Drafts waiting to be published on one site. */
export async function listDrafts(school: string) {
  const rows = await getDb()
    .select()
    .from(contentDrafts)
    .where(eq(contentDrafts.school, school))
    .orderBy(contentDrafts.createdAt);
  return rows.map((d) => ({
    kind: d.kind,
    key: d.key,
    data: d.data,
    photo_url: d.photoPath ? mediaUrl(d.photoPath) : null,
    revision: d.revision,
    updated_by: d.updatedByName,
    updated_at: d.updatedAt.toISOString(),
  }));
}

/* ---------- Items in lists: news, fees, photos, staff, extra pages ---------- */

export type ItemKind = "news" | "fee" | "photo" | "staff" | "page";

/*
 * The tables share `id` and `school`, which is all the shared code below touches; treating
 * them as one table type keeps Drizzle's types out of the way. Values are checked by each
 * server function's validator before they get here.
 */
const TABLES = {
  news: newsPosts,
  fee: feeItems,
  photo: galleryPhotos,
  staff: staffProfiles,
  page: sitePages,
} as unknown as Record<ItemKind, typeof newsPosts>;

const PHOTO_COLUMNS = {
  news: null,
  fee: null,
  page: null,
  photo: { path: "storagePath", contentType: "contentType" },
  staff: { path: "photoPath", contentType: "photoContentType" },
} as const;

type Row = Record<string, JsonValue>;

/** Refuses an address another extra page of the same site has. */
async function requireFreeAddress(tx: Tx, ref: DraftRef, slug: string) {
  const [other] = await tx
    .select({ id: sitePages.id })
    .from(sitePages)
    .where(
      and(eq(sitePages.school, ref.school), eq(sitePages.slug, slug), ne(sitePages.id, ref.key)),
    );
  if (other) throw new SaveProblem("address-taken");
}

/** Keeps an extra page's published version, as its editing form holds it. */
async function keepPageVersion(tx: Tx, actor: Actor, ref: DraftRef, row: Row) {
  const version = { school: ref.school, key: extraPageLink(ref.key) };
  const content = { ...(row["content"] as FormValues), slug: row["slug"] ?? "" };
  await addVersion(tx, actor, version, content);
}

export async function saveItem(
  actor: Actor,
  input: {
    kind: ItemKind;
    school: string;
    /** Null for a new item. */
    id: string | null;
    /** The draft revision the person was looking at, or null when there was none. */
    seen: string | null;
    asDraft: boolean;
    /** The form's values, kept in a draft. */
    data: FormValues;
    /** The same values as the live table's columns. */
    row: Row;
    /** The address of a gallery photo or of a staff member's photo; null for none. */
    photoUrl?: string | null;
  },
) {
  const { kind, school } = input;
  const table = TABLES[kind];
  const ref = { school, kind, key: input.id ?? crypto.randomUUID() };
  const label = itemLabel(kind, ref.key, input.data);
  const live = and(eq(table.id, ref.key), eq(table.school, school));

  await getDb().transaction(async (tx) => {
    const draft = await openDraft(tx, ref, input.seen);
    const [found] = input.id ? await tx.select().from(table).where(live).for("update") : [];
    const before = (found as unknown as Row | undefined) ?? null;
    if (input.id && !before && !draft) throw new SaveProblem("not-found");

    const photoUrl = input.photoUrl ?? null;
    const photos = await usePhotos(tx, school, mediaUrlsIn([photoUrl, input.data]));
    const path = photoUrl && mediaPath(photoUrl);
    const photo = path ? { path, contentType: photos.get(path)! } : null;

    if (input.asDraft) {
      await writeDraft(tx, actor, ref, draft, { data: input.data, label, photo });
      return;
    }

    if (kind === "page") await requireFreeAddress(tx, ref, String(input.row["slug"]));
    const columns = PHOTO_COLUMNS[kind];
    const values: Row = { ...input.row };
    if (columns) {
      values[columns.path] = photo?.path ?? null;
      values[columns.contentType] = photo?.contentType ?? null;
    }
    await removeDraft(tx, draft);
    if (!before) {
      await tx.insert(table).values({ ...values, id: ref.key, school } as never);
      if (kind === "page") await keepPageVersion(tx, actor, ref, values);
      await logActivity(tx, actor, { ...ref, action: "created", label });
      return;
    }
    await tx
      .update(table)
      .set(values as never)
      .where(live);
    const changes = listChanges(
      Object.fromEntries(Object.keys(values).map((k) => [k, before[k] ?? null])),
      values,
    );
    if (kind === "page" && changes.some((c) => c.path[0] !== "isPublished")) {
      await keepPageVersion(tx, actor, ref, values);
    }
    if (changes.length > 0 || draft) {
      await logActivity(tx, actor, { ...ref, action: "updated", label, changes });
    }
  });
}

/** Deletes an item and its draft. Its photo stays in the library. */
export async function deleteItem(
  actor: Actor,
  input: { kind: ItemKind; school: string; id: string },
) {
  const { kind, school } = input;
  const table = TABLES[kind];
  const ref = { school, kind, key: input.id };
  await getDb().transaction(async (tx) => {
    await tx.delete(contentDrafts).where(draftWhere(ref));
    const [found] = await tx
      .delete(table)
      .where(and(eq(table.id, input.id), eq(table.school, school)))
      .returning();
    if (!found) throw new SaveProblem("not-found");
    const row = found as unknown as Row;
    await logActivity(tx, actor, {
      ...ref,
      action: "deleted",
      label: itemLabel(kind, input.id, row),
    });
  });
}

/** Throws a draft away; what is published stays. */
export async function discardDraft(actor: Actor, ref: DraftRef, seen: string) {
  await getDb().transaction(async (tx) => {
    const draft = await openDraft(tx, ref, seen);
    await removeDraft(tx, draft);
    const label = itemLabel(ref.kind, ref.key, draft?.data ?? {});
    await logActivity(tx, actor, { ...ref, action: "draft_discarded", label });
  });
}

/* ---------- One of a kind: the admissions text and the website sections ---------- */

export async function saveAdmissions(
  actor: Actor,
  input: {
    school: string;
    seen: string | null;
    asDraft: boolean;
    data: { title_en: string; title_sw: string; body_en: string; body_sw: string };
  },
) {
  const { school, data } = input;
  const ref = { school, kind: "admissions" as const, key: "admissions" };
  const t = schoolContent;
  await getDb().transaction(async (tx) => {
    const draft = await openDraft(tx, ref, input.seen);
    if (input.asDraft) {
      await writeDraft(tx, actor, ref, draft, { data, label: ADMISSIONS_LABEL });
      return;
    }
    const [before] = await tx
      .select({ titleEn: t.titleEn, titleSw: t.titleSw, bodyEn: t.bodyEn, bodySw: t.bodySw })
      .from(t)
      .where(and(eq(t.school, school), eq(t.section, "admissions")))
      .for("update");
    const values = {
      titleEn: data.title_en,
      titleSw: data.title_sw,
      bodyEn: data.body_en,
      bodySw: data.body_sw,
    };
    await removeDraft(tx, draft);
    await tx
      .insert(t)
      .values({ school, section: "admissions", ...values })
      .onConflictDoUpdate({ target: [t.school, t.section], set: values });
    const changes = listChanges(before ?? {}, values);
    if (changes.length > 0 || draft) {
      await logActivity(tx, actor, {
        ...ref,
        action: "updated",
        label: ADMISSIONS_LABEL,
        changes,
      });
    }
  });
}

/** Saves a section's wording as a draft. */
export async function saveSectionDraft(
  actor: Actor,
  input: { scope: string; def: SectionDef; seen: string | null; content: FormValues },
) {
  const ref = { school: input.scope, kind: "section" as const, key: input.def.key };
  await getDb().transaction(async (tx) => {
    const draft = await openDraft(tx, ref, input.seen);
    await usePhotos(tx, input.scope, mediaUrlsIn(input.content));
    await writeDraft(tx, actor, ref, draft, { data: input.content, label: input.def.name });
  });
}

const versionsOf = (ref: { school: string; key: string }) =>
  and(eq(sectionVersions.school, ref.school), eq(sectionVersions.key, ref.key));

/** Keeps the version being published, and the one it replaces if none was kept before. */
async function keepVersion(
  tx: Tx,
  actor: Actor,
  ref: { school: string; key: string },
  before: JsonValue | null,
  content: JsonValue | null,
) {
  const [kept] = await tx
    .select({ id: sectionVersions.id })
    .from(sectionVersions)
    .where(versionsOf(ref))
    .limit(1);
  if (!kept) await tx.insert(sectionVersions).values({ ...ref, content: before });
  await addVersion(tx, actor, ref, content);
}

async function addVersion(
  tx: Tx,
  actor: Actor,
  ref: { school: string; key: string },
  content: JsonValue | null,
) {
  await tx.insert(sectionVersions).values({
    ...ref,
    content,
    publishedByName: actor.name || actor.email,
    publishedAt: new Date(),
  });
}

/** The published versions of a section or extra page, newest (the current one) first. */
export async function listSectionVersions(ref: { school: string; key: string }) {
  const rows = await getDb()
    .select()
    .from(sectionVersions)
    .where(versionsOf(ref))
    .orderBy(desc(sectionVersions.id))
    .limit(50);
  return rows.map((v) => ({
    id: v.id,
    content: v.content ?? null,
    published_by: v.publishedByName,
    published_at: v.publishedAt?.toISOString() ?? null,
  }));
}

/**
 * Publishes a section's wording and its on/off switch. `content` undefined changes the switch
 * only and leaves any draft alone; null goes back to the built-in content.
 */
export async function publishSection(
  actor: Actor,
  input: {
    scope: string;
    def: SectionDef;
    seen: string | null;
    enabled: boolean;
    content: FormValues | null | undefined;
  },
) {
  const { scope, def, enabled, content } = input;
  const ref = { school: scope, kind: "section" as const, key: def.key };
  const t = siteSections;
  const school = scope === "group" ? null : await loadManagedSchool(scope);
  const defaults = school ? getSchoolDefaults(school) : GROUP_DEFAULTS;
  await getDb().transaction(async (tx) => {
    const draft = content === undefined ? null : await openDraft(tx, ref, input.seen);
    await usePhotos(tx, scope, mediaUrlsIn(content));
    const [before] = await tx
      .select({ enabled: t.enabled, content: t.content })
      .from(t)
      .where(and(eq(t.school, scope), eq(t.key, def.key)))
      .for("update");
    await removeDraft(tx, draft);
    await tx
      .insert(t)
      .values({ school: scope, key: def.key, enabled, content: content ?? null })
      .onConflictDoUpdate({
        target: [t.school, t.key],
        set: content === undefined ? { enabled } : { enabled, content },
      });

    if (enabled !== (before?.enabled ?? true)) {
      const action = enabled ? "shown" : "hidden";
      await logActivity(tx, actor, { ...ref, action, label: def.name });
    }
    if (content === undefined) return;
    // Compare what visitors saw with what they see now, built-in wording included.
    const shown = (saved: JsonValue | null) =>
      currentSectionContent(def, defaults, { [def.key]: { enabled, content: saved } });
    const changes = listChanges(shown(before?.content ?? null), shown(content));
    if (changes.length > 0) {
      await keepVersion(
        tx,
        actor,
        { school: scope, key: def.key },
        before?.content ?? null,
        content,
      );
    }
    if (changes.length > 0 || draft) {
      const action = content === null ? "reset" : "updated";
      await logActivity(tx, actor, { ...ref, action, label: def.name, changes });
    }
  });
}
