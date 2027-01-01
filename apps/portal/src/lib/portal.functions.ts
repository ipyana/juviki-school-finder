/*
 * Everything the portal reads and changes. Each function checks, on the server, that the
 * signed-in person holds a role for that school before it touches the database.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import type { SchoolContent } from "@juviki/core/cms-types";
import type { JsonValue } from "@juviki/core/site-content/fields";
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
  return {
    userId: user.id,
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
  return s;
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

export const saveAdmissionsText = createServerFn({ method: "POST" })
  .validator(
    schoolInput.extend({
      title_en: text(180).min(1),
      title_sw: text(180).min(1),
      body_en: text(2000).min(1),
      body_sw: text(2000).min(1),
    }),
  )
  .handler(async ({ data }) => {
    const s = await requireContentAccess(data.school);
    const values = {
      titleEn: data.title_en,
      titleSw: data.title_sw,
      bodyEn: data.body_en,
      bodySw: data.body_sw,
    };
    await s.db
      .insert(s.schema.schoolContent)
      .values({ school: data.school, section: "admissions", ...values })
      .onConflictDoUpdate({
        target: [s.schema.schoolContent.school, s.schema.schoolContent.section],
        set: values,
      });
    return { ok: true as const };
  });

export const saveNews = createServerFn({ method: "POST" })
  .validator(
    schoolInput.extend({
      id: z.uuid().nullable(),
      title_en: text(180).min(1),
      title_sw: text(180).min(1),
      body_en: text(10000).min(1),
      body_sw: text(10000).min(1),
      published_on: z.iso.date(),
      is_published: z.boolean(),
    }),
  )
  .handler(async ({ data }) => {
    const s = await requireContentAccess(data.school);
    const t = s.schema.newsPosts;
    const values = {
      titleEn: data.title_en,
      titleSw: data.title_sw,
      bodyEn: data.body_en,
      bodySw: data.body_sw,
      publishedOn: data.published_on,
      isPublished: data.is_published,
    };
    if (data.id) {
      await s.db
        .update(t)
        .set(values)
        .where(s.and(s.eq(t.id, data.id), s.eq(t.school, data.school)));
    } else {
      await s.db.insert(t).values({ ...values, school: data.school });
    }
    return { ok: true as const };
  });

const deleteInput = schoolInput.extend({ id: z.uuid() });

export const deleteNews = createServerFn({ method: "POST" })
  .validator(deleteInput)
  .handler(async ({ data }) => {
    const s = await requireContentAccess(data.school);
    const t = s.schema.newsPosts;
    await s.db.delete(t).where(s.and(s.eq(t.id, data.id), s.eq(t.school, data.school)));
    return { ok: true as const };
  });

export const saveFee = createServerFn({ method: "POST" })
  .validator(
    schoolInput.extend({
      id: z.uuid().nullable(),
      label_en: text(120).min(1),
      label_sw: text(120).min(1),
      amount: z.number().min(0).max(1_000_000_000),
      details_en: text(500),
      details_sw: text(500),
      sort_order: z.number().int(),
      is_published: z.boolean(),
    }),
  )
  .handler(async ({ data }) => {
    const s = await requireContentAccess(data.school);
    const t = s.schema.feeItems;
    const values = {
      labelEn: data.label_en,
      labelSw: data.label_sw,
      amount: data.amount,
      detailsEn: data.details_en,
      detailsSw: data.details_sw,
      sortOrder: data.sort_order,
      isPublished: data.is_published,
    };
    if (data.id) {
      await s.db
        .update(t)
        .set(values)
        .where(s.and(s.eq(t.id, data.id), s.eq(t.school, data.school)));
    } else {
      await s.db.insert(t).values({ ...values, school: data.school });
    }
    return { ok: true as const };
  });

export const deleteFee = createServerFn({ method: "POST" })
  .validator(deleteInput)
  .handler(async ({ data }) => {
    const s = await requireContentAccess(data.school);
    const t = s.schema.feeItems;
    await s.db.delete(t).where(s.and(s.eq(t.id, data.id), s.eq(t.school, data.school)));
    return { ok: true as const };
  });

const photoDetails = {
  caption_en: text(200),
  caption_sw: text(200),
  sort_order: z.number().int(),
  is_published: z.boolean(),
};

export const savePhotoDetails = createServerFn({ method: "POST" })
  .validator(schoolInput.extend({ id: z.uuid(), ...photoDetails }))
  .handler(async ({ data }) => {
    const s = await requireContentAccess(data.school);
    const t = s.schema.galleryPhotos;
    await s.db
      .update(t)
      .set({
        captionEn: data.caption_en,
        captionSw: data.caption_sw,
        sortOrder: data.sort_order,
        isPublished: data.is_published,
      })
      .where(s.and(s.eq(t.id, data.id), s.eq(t.school, data.school)));
    return { ok: true as const };
  });

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** Uploads a new gallery photo. Sent as form data: school, file, captions, order, visibility. */
export const uploadPhoto = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    if (!(input instanceof FormData)) throw new Error("Expected form data");
    const file = input.get("file");
    if (!(file instanceof File)) throw new Error("No photo was sent");
    if (file.size > PHOTO_MAX_BYTES || photoValidationError(file)) {
      throw new Error("Photo must be JPEG, PNG or WebP and at most 5 MB");
    }
    const fields = schoolInput.extend(photoDetails).parse({
      school: input.get("school"),
      caption_en: input.get("caption_en") ?? "",
      caption_sw: input.get("caption_sw") ?? "",
      sort_order: Number(input.get("sort_order") ?? 0) || 0,
      is_published: input.get("is_published") === "true",
    });
    return { ...fields, file };
  })
  .handler(async ({ data }) => {
    const s = await requireContentAccess(data.school);
    const { saveUpload, removeUpload } = await import("@juviki/core/storage.server");
    const bytes = new Uint8Array(await data.file.arrayBuffer());
    // Trust the file's contents, not the type the browser reported.
    const contentType = sniffImageType(bytes);
    if (!contentType) throw new Error("Photo must be JPEG, PNG or WebP and at most 5 MB");
    const storagePath = `${data.school}/${crypto.randomUUID()}.${EXTENSIONS[contentType]}`;
    await saveUpload(storagePath, bytes);
    try {
      await s.db.insert(s.schema.galleryPhotos).values({
        school: data.school,
        storagePath,
        contentType,
        captionEn: data.caption_en,
        captionSw: data.caption_sw,
        sortOrder: data.sort_order,
        isPublished: data.is_published,
      });
    } catch (error) {
      await removeUpload(storagePath);
      throw error;
    }
    return { ok: true as const };
  });

export const deletePhoto = createServerFn({ method: "POST" })
  .validator(deleteInput)
  .handler(async ({ data }) => {
    const s = await requireContentAccess(data.school);
    const t = s.schema.galleryPhotos;
    const [deleted] = await s.db
      .delete(t)
      .where(s.and(s.eq(t.id, data.id), s.eq(t.school, data.school)))
      .returning({ storagePath: t.storagePath });
    if (deleted) {
      const { removeUpload } = await import("@juviki/core/storage.server");
      await removeUpload(deleted.storagePath).catch((error: unknown) =>
        console.warn("Uploaded file cleanup needs attention", error),
      );
    }
    return { ok: true as const };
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

/**
 * Switches a website section on or off and saves its content, checked against the section's
 * fields. `content` undefined keeps what is saved; null goes back to the built-in content.
 */
export const saveSiteSection = createServerFn({ method: "POST" })
  .validator(
    z.object({
      scope: siteScopeSchema,
      key: z.string().max(60),
      enabled: z.boolean(),
      content: z.json().nullable().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const s = await requireContentAccess(data.scope);
    const { sectionDef, parseSectionContent } = await import("@juviki/core/site-sections");
    const def = sectionDef(data.key);
    if (!def || def.scope !== (data.scope === "group" ? "group" : "school")) {
      throw new Error("Unknown section");
    }
    if (!def.canHide && !data.enabled) throw new Error("This section can't be switched off");
    let content: JsonValue | null | undefined = data.content as JsonValue | null | undefined;
    if (content) {
      const parsed = parseSectionContent(def, content);
      if (!parsed) throw new Error("The content doesn't fit this section");
      content = parsed;
    }
    const t = s.schema.siteSections;
    const set =
      content === undefined ? { enabled: data.enabled } : { enabled: data.enabled, content };
    await s.db
      .insert(t)
      .values({
        school: data.scope,
        key: data.key,
        enabled: data.enabled,
        content: content ?? null,
      })
      .onConflictDoUpdate({ target: [t.school, t.key], set });
    return { ok: true as const };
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
      const user = await s.requireUser();
      await s.db
        .insert(s.schema.siteAssets)
        .values({ school: data.scope, storagePath, contentType, uploadedBy: user.id });
    } catch (error) {
      await removeUpload(storagePath);
      throw error;
    }
    return { url: mediaUrl(storagePath) };
  });

/* ---------- Staff profiles ---------- */

const staffFields = schoolInput.extend({
  id: z.uuid().nullable(),
  name: text(120).min(1),
  role_en: text(120).min(1),
  role_sw: text(120).min(1),
  bio_en: text(1500),
  bio_sw: text(1500),
  sort_order: z.number().int(),
  is_published: z.boolean(),
  remove_photo: z.boolean(),
});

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
    const fields = staffFields.parse({
      school: str("school"),
      id: str("id") || null,
      name: str("name"),
      role_en: str("role_en"),
      role_sw: str("role_sw"),
      bio_en: str("bio_en"),
      bio_sw: str("bio_sw"),
      sort_order: Number(str("sort_order")) || 0,
      is_published: str("is_published") === "true",
      remove_photo: str("remove_photo") === "true",
    });
    return { ...fields, photo };
  })
  .handler(async ({ data }) => {
    const s = await requireContentAccess(data.school);
    const t = s.schema.staffProfiles;
    const { saveUpload, removeUpload } = await import("@juviki/core/storage.server");

    const [existing] = data.id
      ? await s.db
          .select({ photoPath: t.photoPath })
          .from(t)
          .where(s.and(s.eq(t.id, data.id), s.eq(t.school, data.school)))
          .limit(1)
      : [];
    if (data.id && !existing) throw new Error("Staff profile not found");

    let photo: { photoPath: string | null; photoContentType: string | null } | undefined;
    if (data.photo) {
      const bytes = new Uint8Array(await data.photo.arrayBuffer());
      const contentType = sniffImageType(bytes);
      if (!contentType) throw new Error("Photo must be JPEG, PNG or WebP and at most 5 MB");
      const path = `${data.school}/staff/${crypto.randomUUID()}.${EXTENSIONS[contentType]}`;
      await saveUpload(path, bytes);
      photo = { photoPath: path, photoContentType: contentType };
    } else if (data.remove_photo) {
      photo = { photoPath: null, photoContentType: null };
    }

    const values = {
      name: data.name,
      roleEn: data.role_en,
      roleSw: data.role_sw,
      bioEn: data.bio_en,
      bioSw: data.bio_sw,
      sortOrder: data.sort_order,
      isPublished: data.is_published,
      ...photo,
    };
    try {
      if (data.id) {
        await s.db
          .update(t)
          .set(values)
          .where(s.and(s.eq(t.id, data.id), s.eq(t.school, data.school)));
      } else {
        await s.db.insert(t).values({ ...values, school: data.school });
      }
    } catch (error) {
      if (photo?.photoPath) await removeUpload(photo.photoPath);
      throw error;
    }
    // The old photo file is no longer used once a new one is saved or the photo is removed.
    if (photo && existing?.photoPath) {
      await removeUpload(existing.photoPath).catch((error: unknown) =>
        console.warn("Uploaded file cleanup needs attention", error),
      );
    }
    return { ok: true as const };
  });

export const deleteStaff = createServerFn({ method: "POST" })
  .validator(deleteInput)
  .handler(async ({ data }) => {
    const s = await requireContentAccess(data.school);
    const t = s.schema.staffProfiles;
    const [deleted] = await s.db
      .delete(t)
      .where(s.and(s.eq(t.id, data.id), s.eq(t.school, data.school)))
      .returning({ photoPath: t.photoPath });
    if (deleted?.photoPath) {
      const { removeUpload } = await import("@juviki/core/storage.server");
      await removeUpload(deleted.photoPath).catch((error: unknown) =>
        console.warn("Uploaded file cleanup needs attention", error),
      );
    }
    return { ok: true as const };
  });
