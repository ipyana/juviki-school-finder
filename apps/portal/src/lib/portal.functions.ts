/*
 * Everything the portal reads and changes. Each function checks, on the server, that the
 * signed-in person holds a role for that school before it touches the database.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { ACTIVITY_KINDS, DRAFT_KINDS } from "@juviki/core/activity";
import type { SchoolContent } from "@juviki/core/cms-types";
import type { JsonValue } from "@juviki/core/site-content/fields";
import { extraPageId } from "@juviki/core/site-content/links";
import type { ExtraPage } from "@juviki/core/site-content/pages";
import type { SiteSections } from "@juviki/core/site-sections";
import { PHOTO_MAX_BYTES, photoValidationError, sniffImageType } from "@juviki/core/cms-validation";
import { SCHOOL_SLUGS } from "@juviki/core/schools";

const ALL_SCHOOLS = [...SCHOOL_SLUGS];
const schoolSlugSchema = z.enum(SCHOOL_SLUGS);

async function server() {
  const [session, permissions, db, drizzle] = await Promise.all([
    import("@/server/session.server"),
    import("@juviki/core/permissions"),
    import("@juviki/core/db.server"),
    import("drizzle-orm"),
  ]);
  return { ...session, ...permissions, db: db.getDb(), schema: db.schema, ...drizzle };
}

/** Who is signed in and what they may do; null when nobody is. */
export const getStaffSession = createServerFn({ method: "GET" }).handler(async () => {
  const { getCurrentUser, contentSchools, admissionsSchools, userAdminSchools, isSuperAdmin } =
    await server();
  const user = await getCurrentUser();
  if (!user) return null;
  const { backupCodesLeft } = await import("@/server/two-step.server");
  return {
    userId: user.id,
    twoStep: {
      on: user.twoStepOn,
      codesLeft: user.twoStepOn ? await backupCodesLeft(user.id) : 0,
    },
    email: user.email,
    name: user.name,
    contentSchools: contentSchools(user.memberships, ALL_SCHOOLS),
    admissionsSchools: admissionsSchools(user.memberships, ALL_SCHOOLS),
    userAdminSchools: userAdminSchools(user.memberships, ALL_SCHOOLS),
    isSuperAdmin: isSuperAdmin(user.memberships),
    memberships: user.memberships.map((m) => ({ role: m.role, school: m.school })),
  };
});

export type StaffSession = NonNullable<Awaited<ReturnType<typeof getStaffSession>>>;

async function requireContentAccess(school: string) {
  const s = await server();
  const user = await s.requireUser();
  if (!s.canEditContent(user.memberships, school)) throw new s.AccessDenied();
  return { ...s, user };
}

/**
 * Runs a save, and returns a problem code instead of throwing when the page can explain it:
 * someone else changed the draft first, or the item is gone.
 */
async function saving(run: (drafts: typeof import("@/server/drafts.server")) => Promise<void>) {
  const drafts = await import("@/server/drafts.server");
  try {
    await run(drafts);
    return { ok: true as const, problem: null };
  } catch (error) {
    if (error instanceof drafts.SaveProblem) return { ok: false as const, problem: error.code };
    throw error;
  }
}

/* ---------- Admissions: applications and enquiries ---------- */

export const listApplications = createServerFn({ method: "GET" }).handler(async () => {
  const s = await server();
  const user = await s.requireUser();
  const schools = s.admissionsSchools(user.memberships, ALL_SCHOOLS);
  if (schools.length === 0) return [];
  const rows = await s.db
    .select()
    .from(s.schema.applications)
    .where(s.inArray(s.schema.applications.school, schools))
    .orderBy(s.desc(s.schema.applications.createdAt))
    .limit(500);
  return rows.map((a) => ({
    id: a.id,
    school: a.school,
    child_name: a.childName,
    date_of_birth: a.dateOfBirth,
    gender: a.gender,
    class_applying: a.classApplying,
    previous_school: a.previousSchool,
    parent_name: a.parentName,
    relationship: a.relationship,
    phone: a.phone,
    email: a.email,
    address: a.address,
    notes: a.notes,
    created_at: a.createdAt.toISOString(),
  }));
});

export const listEnquiries = createServerFn({ method: "GET" }).handler(async () => {
  const s = await server();
  const user = await s.requireUser();
  const schools = s.admissionsSchools(user.memberships, ALL_SCHOOLS);
  if (schools.length === 0) return [];
  const rows = await s.db
    .select()
    .from(s.schema.enquiries)
    .where(s.inArray(s.schema.enquiries.school, schools))
    .orderBy(s.desc(s.schema.enquiries.createdAt))
    .limit(500);
  return rows.map((q) => ({
    id: q.id,
    school: q.school,
    parent_name: q.parentName,
    phone: q.phone,
    email: q.email,
    message: q.message,
    created_at: q.createdAt.toISOString(),
  }));
});

/* ---------- Website content ---------- */

const schoolInput = z.object({ school: schoolSlugSchema });

export const getCmsContent = createServerFn({ method: "GET" })
  .validator(schoolInput)
  .handler(async ({ data }): Promise<SchoolContent> => {
    await requireContentAccess(data.school);
    const { loadSchoolContent } = await import("@juviki/core/content.server");
    return loadSchoolContent(data.school, { includeHidden: true });
  });

const text = (max: number) => z.string().trim().max(max);

/**
 * How something is saved. `draft_revision` is the draft the person was looking at (null for
 * none), so a colleague's newer draft is never overwritten unseen.
 */
const draftRevision = { draft_revision: z.uuid().nullable() };
const savingAs = { as_draft: z.boolean(), ...draftRevision };

/** Refuses empty required fields when publishing; a draft may be unfinished. */
const needs =
  (...fields: string[]) =>
  (value: { as_draft: boolean }) =>
    value.as_draft || fields.every((f) => (value as Record<string, unknown>)[f] !== "");

const admissionsFields = z.object({
  title_en: text(180),
  title_sw: text(180),
  body_en: text(2000),
  body_sw: text(2000),
});

export const saveAdmissionsText = createServerFn({ method: "POST" })
  .validator(
    schoolInput
      .extend({ ...savingAs, ...admissionsFields.shape })
      .refine(needs("title_en", "title_sw", "body_en", "body_sw"), "Something is missing"),
  )
  .handler(async ({ data }) => {
    const { user } = await requireContentAccess(data.school);
    return saving((d) =>
      d.saveAdmissions(user, {
        school: data.school,
        seen: data.draft_revision,
        asDraft: data.as_draft,
        data: admissionsFields.parse(data),
      }),
    );
  });

const newsFields = z.object({
  title_en: text(180),
  title_sw: text(180),
  body_en: text(10000),
  body_sw: text(10000),
  published_on: z.union([z.literal(""), z.iso.date()]),
  is_published: z.boolean(),
});

export const saveNews = createServerFn({ method: "POST" })
  .validator(
    schoolInput
      .extend({ id: z.uuid().nullable(), ...savingAs, ...newsFields.shape })
      .refine(
        needs("title_en", "title_sw", "body_en", "body_sw", "published_on"),
        "Something is missing",
      ),
  )
  .handler(async ({ data }) => {
    const { user } = await requireContentAccess(data.school);
    return saving((d) =>
      d.saveItem(user, {
        kind: "news",
        school: data.school,
        id: data.id,
        seen: data.draft_revision,
        asDraft: data.as_draft,
        data: newsFields.parse(data),
        row: {
          titleEn: data.title_en,
          titleSw: data.title_sw,
          bodyEn: data.body_en,
          bodySw: data.body_sw,
          publishedOn: data.published_on,
          isPublished: data.is_published,
        },
      }),
    );
  });

const deleteInput = schoolInput.extend({ id: z.uuid() });

export const deleteNews = createServerFn({ method: "POST" })
  .validator(deleteInput)
  .handler(async ({ data }) => {
    const { user } = await requireContentAccess(data.school);
    return saving((d) => d.deleteItem(user, { kind: "news", ...data }));
  });

const feeFields = z.object({
  label_en: text(120),
  label_sw: text(120),
  /** Null only in a draft. */
  amount: z.number().min(0).max(1_000_000_000).nullable(),
  details_en: text(500),
  details_sw: text(500),
  sort_order: z.number().int(),
  is_published: z.boolean(),
});

export const saveFee = createServerFn({ method: "POST" })
  .validator(
    schoolInput
      .extend({ id: z.uuid().nullable(), ...savingAs, ...feeFields.shape })
      .refine(needs("label_en", "label_sw"), "Something is missing")
      .refine((v) => v.as_draft || v.amount !== null, "The amount is missing"),
  )
  .handler(async ({ data }) => {
    const { user } = await requireContentAccess(data.school);
    return saving((d) =>
      d.saveItem(user, {
        kind: "fee",
        school: data.school,
        id: data.id,
        seen: data.draft_revision,
        asDraft: data.as_draft,
        data: feeFields.parse(data),
        row: {
          labelEn: data.label_en,
          labelSw: data.label_sw,
          amount: data.amount,
          detailsEn: data.details_en,
          detailsSw: data.details_sw,
          sortOrder: data.sort_order,
          isPublished: data.is_published,
        },
      }),
    );
  });

export const deleteFee = createServerFn({ method: "POST" })
  .validator(deleteInput)
  .handler(async ({ data }) => {
    const { user } = await requireContentAccess(data.school);
    return saving((d) => d.deleteItem(user, { kind: "fee", ...data }));
  });

const photoFields = z.object({
  caption_en: text(200),
  caption_sw: text(200),
  sort_order: z.number().int(),
  is_published: z.boolean(),
});

const photoRow = (data: z.infer<typeof photoFields>) => ({
  captionEn: data.caption_en,
  captionSw: data.caption_sw,
  sortOrder: data.sort_order,
  isPublished: data.is_published,
});

export const savePhotoDetails = createServerFn({ method: "POST" })
  .validator(schoolInput.extend({ id: z.uuid(), ...savingAs, ...photoFields.shape }))
  .handler(async ({ data }) => {
    const { user } = await requireContentAccess(data.school);
    return saving((d) =>
      d.saveItem(user, {
        kind: "photo",
        school: data.school,
        id: data.id,
        seen: data.draft_revision,
        asDraft: data.as_draft,
        data: photoFields.parse(data),
        row: photoRow(data),
      }),
    );
  });

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** Uploads a new gallery photo. Form data: school, file, captions, order, visibility, as_draft. */
export const uploadPhoto = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    if (!(input instanceof FormData)) throw new Error("Expected form data");
    const file = input.get("file");
    if (!(file instanceof File)) throw new Error("No photo was sent");
    if (file.size > PHOTO_MAX_BYTES || photoValidationError(file)) {
      throw new Error("Photo must be JPEG, PNG or WebP and at most 5 MB");
    }
    const fields = schoolInput.extend({ as_draft: z.boolean(), ...photoFields.shape }).parse({
      school: input.get("school"),
      caption_en: input.get("caption_en") ?? "",
      caption_sw: input.get("caption_sw") ?? "",
      sort_order: Number(input.get("sort_order") ?? 0) || 0,
      is_published: input.get("is_published") === "true",
      as_draft: input.get("as_draft") === "true",
    });
    return { ...fields, file };
  })
  .handler(async ({ data }) => {
    const { user } = await requireContentAccess(data.school);
    const { saveUpload } = await import("@juviki/core/storage.server");
    const bytes = new Uint8Array(await data.file.arrayBuffer());
    // Trust the file's contents, not the type the browser reported.
    const contentType = sniffImageType(bytes);
    if (!contentType) throw new Error("Photo must be JPEG, PNG or WebP and at most 5 MB");
    const path = `${data.school}/${crypto.randomUUID()}.${EXTENSIONS[contentType]}`;
    await saveUpload(path, bytes);
    return saving((d) =>
      d.saveItem(user, {
        kind: "photo",
        school: data.school,
        id: null,
        seen: null,
        asDraft: data.as_draft,
        data: photoFields.parse(data),
        row: photoRow(data),
        photo: { path, contentType },
      }),
    );
  });

export const deletePhoto = createServerFn({ method: "POST" })
  .validator(deleteInput)
  .handler(async ({ data }) => {
    const { user } = await requireContentAccess(data.school);
    return saving((d) => d.deleteItem(user, { kind: "photo", ...data }));
  });

/* ---------- Dashboard ---------- */

/** Counts for the dashboard, limited to the schools this person may see. */
export const getDashboard = createServerFn({ method: "GET" }).handler(async () => {
  const s = await server();
  const user = await s.requireUser();
  const admissions = s.admissionsSchools(user.memberships, ALL_SCHOOLS);
  const content = s.contentSchools(user.memberships, ALL_SCHOOLS);
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const t = s.schema;

  const countWhere = async (table: typeof t.applications | typeof t.enquiries) => {
    if (admissions.length === 0) return null;
    const [row] = await s.db
      .select({ n: s.count() })
      .from(table)
      .where(s.and(s.inArray(table.school, admissions), s.gte(table.createdAt, since)));
    return row?.n ?? 0;
  };
  const countContent = async (table: typeof t.newsPosts | typeof t.galleryPhotos) => {
    if (content.length === 0) return null;
    const [row] = await s.db
      .select({ n: s.count() })
      .from(table)
      .where(s.and(s.inArray(table.school, content), s.eq(table.isPublished, true)));
    return row?.n ?? 0;
  };

  const [applications, enquiries, news, photos] = await Promise.all([
    countWhere(t.applications),
    countWhere(t.enquiries),
    countContent(t.newsPosts),
    countContent(t.galleryPhotos),
  ]);
  return { applications, enquiries, news, photos };
});

/* ---------- Pages and sections ---------- */

/** A school's site, or "group" for the main JUVIKI Schools site (super admins only). */
const siteScopeSchema = z.enum([...SCHOOL_SLUGS, "group"]);

export const getSiteSections = createServerFn({ method: "GET" })
  .validator(z.object({ scope: siteScopeSchema }))
  .handler(async ({ data }): Promise<SiteSections> => {
    await requireContentAccess(data.scope);
    const { loadSiteSections } = await import("@juviki/core/content.server");
    return loadSiteSections(data.scope);
  });

/** Drafts waiting to be published on one site. */
export const getDrafts = createServerFn({ method: "GET" })
  .validator(z.object({ scope: siteScopeSchema }))
  .handler(async ({ data }) => {
    await requireContentAccess(data.scope);
    const { listDrafts } = await import("@/server/drafts.server");
    return listDrafts(data.scope);
  });

export type DraftInfo = Awaited<ReturnType<typeof getDrafts>>[number];

/** Throws a draft away; what is published stays as it is. */
export const discardDraft = createServerFn({ method: "POST" })
  .validator(
    z.object({
      scope: siteScopeSchema,
      kind: z.enum(DRAFT_KINDS),
      key: z.string().max(60),
      draft_revision: z.uuid(),
    }),
  )
  .handler(async ({ data }) => {
    const { user } = await requireContentAccess(data.scope);
    const ref = { school: data.scope, kind: data.kind, key: data.key };
    return saving((d) => d.discardDraft(user, ref, data.draft_revision));
  });

const sectionInput = z.object({
  scope: siteScopeSchema,
  key: z.string().max(60),
});

/** The section's definition, or an error when this site has no such section. */
async function findSection({ scope, key }: z.infer<typeof sectionInput>) {
  const { sectionDef } = await import("@juviki/core/site-sections");
  const def = sectionDef(key);
  if (!def || def.scope !== (scope === "group" ? "group" : "school")) {
    throw new Error("Unknown section");
  }
  return def;
}

/** The versions of a section, or of an extra page ("page:<id>"), that have been published, newest first. */
export const getSectionVersions = createServerFn({ method: "GET" })
  .validator(sectionInput)
  .handler(async ({ data }) => {
    await requireContentAccess(data.scope);
    if (!extraPageId(data.key)) await findSection(data);
    const { listSectionVersions } = await import("@/server/drafts.server");
    return listSectionVersions({ school: data.scope, key: data.key });
  });

const DRAFT_MAX_LENGTH = 300_000;

const draftContent = z
  .record(z.string(), z.json())
  .refine((c) => JSON.stringify(c).length <= DRAFT_MAX_LENGTH, "The draft is too long");

/** Keeps a section's edited content without publishing it. It may be unfinished. */
export const saveSectionDraft = createServerFn({ method: "POST" })
  .validator(
    sectionInput.extend({
      ...draftRevision,
      content: draftContent,
    }),
  )
  .handler(async ({ data }) => {
    const { user } = await requireContentAccess(data.scope);
    const def = await findSection(data);
    return saving((d) =>
      d.saveSectionDraft(user, {
        scope: data.scope,
        def,
        seen: data.draft_revision,
        content: data.content as { [key: string]: JsonValue },
      }),
    );
  });

/**
 * Publishes a website section: its on/off switch and its content, checked against the section's
 * fields. `content` undefined keeps what is saved (and any draft); null goes back to the
 * built-in content.
 */
export const saveSiteSection = createServerFn({ method: "POST" })
  .validator(
    sectionInput.extend({
      ...draftRevision,
      enabled: z.boolean(),
      content: z.json().nullable().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const { user } = await requireContentAccess(data.scope);
    const def = await findSection(data);
    if (!def.canHide && !data.enabled) throw new Error("This section can't be switched off");
    const { parseSectionContent } = await import("@juviki/core/site-sections");
    let content: { [key: string]: JsonValue } | null | undefined;
    if (data.content) {
      content = parseSectionContent(def, data.content as JsonValue);
      if (!content) throw new Error("The content doesn't fit this section");
    } else {
      content = data.content === undefined ? undefined : null;
    }
    return saving((d) =>
      d.publishSection(user, {
        scope: data.scope,
        def,
        seen: data.draft_revision,
        enabled: data.enabled,
        content,
      }),
    );
  });

/* ---------- Extra pages ---------- */

const scopeInput = z.object({ scope: siteScopeSchema });

/** Every extra page of one site, hidden ones too. */
export const getSitePages = createServerFn({ method: "GET" })
  .validator(scopeInput)
  .handler(async ({ data }): Promise<ExtraPage[]> => {
    await requireContentAccess(data.scope);
    const { loadAllPages } = await import("@juviki/core/content.server");
    return loadAllPages(data.scope);
  });

/**
 * Creates or changes an extra page. `content` is the editing form (title, address, blocks), checked
 * against the page's fields when publishing; a draft may be unfinished.
 */
export const saveSitePage = createServerFn({ method: "POST" })
  .validator(
    scopeInput.extend({
      id: z.uuid().nullable(),
      ...savingAs,
      is_published: z.boolean(),
      content: draftContent,
    }),
  )
  .handler(async ({ data }) => {
    const { user } = await requireContentAccess(data.scope);
    const { isReservedSlug, parsePageForm } = await import("@juviki/core/site-content/pages");
    const form = data.content as { [key: string]: JsonValue };
    let row: { [key: string]: JsonValue } = {};
    if (!data.as_draft) {
      const page = parsePageForm(data.scope === "group" ? "group" : "school", form);
      if (!page || isReservedSlug(page.slug)) throw new Error("The page isn't complete");
      row = { ...page, isPublished: data.is_published };
    }
    return saving((d) =>
      d.saveItem(user, {
        kind: "page",
        school: data.scope,
        id: data.id,
        seen: data.draft_revision,
        asDraft: data.as_draft,
        data: { ...form, is_published: data.is_published },
        row,
      }),
    );
  });

export const deleteSitePage = createServerFn({ method: "POST" })
  .validator(scopeInput.extend({ id: z.uuid() }))
  .handler(async ({ data }) => {
    const { user } = await requireContentAccess(data.scope);
    return saving((d) => d.deleteItem(user, { kind: "page", school: data.scope, id: data.id }));
  });

/** Uploads a picture for a website section and returns its address. Form data: scope, file. */
export const uploadSiteAsset = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    if (!(input instanceof FormData)) throw new Error("Expected form data");
    const file = input.get("file");
    if (!(file instanceof File)) throw new Error("No picture was sent");
    if (file.size > PHOTO_MAX_BYTES) throw new Error("Pictures must be at most 5 MB");
    return { scope: siteScopeSchema.parse(input.get("scope")), file };
  })
  .handler(async ({ data }) => {
    const s = await requireContentAccess(data.scope);
    const bytes = new Uint8Array(await data.file.arrayBuffer());
    const contentType = sniffImageType(bytes);
    if (!contentType) throw new Error("Pictures must be JPEG, PNG or WebP");
    const { saveUpload, removeUpload } = await import("@juviki/core/storage.server");
    const { mediaUrl } = await import("@juviki/core/cms-types");
    const storagePath = `${data.scope}/site/${crypto.randomUUID()}.${EXTENSIONS[contentType]}`;
    await saveUpload(storagePath, bytes);
    try {
      await s.db
        .insert(s.schema.siteAssets)
        .values({ school: data.scope, storagePath, contentType, uploadedBy: s.user.id });
    } catch (error) {
      await removeUpload(storagePath);
      throw error;
    }
    return { url: mediaUrl(storagePath) };
  });

/* ---------- Staff profiles ---------- */

const staffFields = z.object({
  name: text(120),
  role_en: text(120),
  role_sw: text(120),
  bio_en: text(1500),
  bio_sw: text(1500),
  sort_order: z.number().int(),
  is_published: z.boolean(),
  remove_photo: z.boolean(),
});

const staffInput = schoolInput
  .extend({ id: z.uuid().nullable(), ...savingAs, ...staffFields.shape })
  .refine(needs("name", "role_en", "role_sw"), "Something is missing");

/**
 * Creates or updates a staff profile. Sent as form data so a photo can come with it: `file`
 * replaces the photo, `remove_photo` takes it away.
 */
export const saveStaff = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    if (!(input instanceof FormData)) throw new Error("Expected form data");
    const file = input.get("file");
    const photo = file instanceof File && file.size > 0 ? file : null;
    if (photo && (photo.size > PHOTO_MAX_BYTES || photoValidationError(photo))) {
      throw new Error("Photo must be JPEG, PNG or WebP and at most 5 MB");
    }
    const str = (k: string) => String(input.get(k) ?? "");
    const fields = staffInput.parse({
      school: str("school"),
      id: str("id") || null,
      as_draft: str("as_draft") === "true",
      draft_revision: str("draft_revision") || null,
      name: str("name"),
      role_en: str("role_en"),
      role_sw: str("role_sw"),
      bio_en: str("bio_en"),
      bio_sw: str("bio_sw"),
      sort_order: Number(str("sort_order")) || 0,
      is_published: str("is_published") === "true",
      remove_photo: !photo && str("remove_photo") === "true",
    });
    return { ...fields, photo };
  })
  .handler(async ({ data }) => {
    const { user } = await requireContentAccess(data.school);
    let photo: { path: string; contentType: string } | null | undefined;
    if (data.photo) {
      const { saveUpload } = await import("@juviki/core/storage.server");
      const bytes = new Uint8Array(await data.photo.arrayBuffer());
      const contentType = sniffImageType(bytes);
      if (!contentType) throw new Error("Photo must be JPEG, PNG or WebP and at most 5 MB");
      const path = `${data.school}/staff/${crypto.randomUUID()}.${EXTENSIONS[contentType]}`;
      await saveUpload(path, bytes);
      photo = { path, contentType };
    } else if (data.remove_photo) {
      photo = null;
    }
    return saving((d) =>
      d.saveItem(user, {
        kind: "staff",
        school: data.school,
        id: data.id,
        seen: data.draft_revision,
        asDraft: data.as_draft,
        data: staffFields.parse(data),
        row: {
          name: data.name,
          roleEn: data.role_en,
          roleSw: data.role_sw,
          bioEn: data.bio_en,
          bioSw: data.bio_sw,
          sortOrder: data.sort_order,
          isPublished: data.is_published,
        },
        photo,
      }),
    );
  });

export const deleteStaff = createServerFn({ method: "POST" })
  .validator(deleteInput)
  .handler(async ({ data }) => {
    const { user } = await requireContentAccess(data.school);
    return saving((d) => d.deleteItem(user, { kind: "staff", ...data }));
  });

/* ---------- Activity log ---------- */

/** One page of the activity log, limited to the schools this person manages. */
export const getActivity = createServerFn({ method: "GET" })
  .validator(
    z.object({
      /** A site, "all-schools" for super admin roles, or null for everything. */
      place: z.enum([...SCHOOL_SLUGS, "group", "all-schools"]).nullable(),
      kind: z.enum(ACTIVITY_KINDS).nullable(),
      before: z.number().int().positive().nullable(),
    }),
  )
  .handler(async ({ data }) => {
    const s = await server();
    const { listActivity } = await import("@/server/activity.server");
    return listActivity(await s.requireUser(), data);
  });

export type ActivityEntry = Awaited<ReturnType<typeof getActivity>>["entries"][number];
