/*
 * Everything the staff area reads and changes. Each function checks, on the server, that the
 * signed-in person holds a role for that school before it touches the database.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import type { SchoolContent } from "@/lib/cms-types";
import { PHOTO_MAX_BYTES, photoValidationError } from "@/lib/cms-validation";
import { schoolSlugSchema } from "@/lib/form-schemas";
import { SCHOOLS } from "@/lib/schools";

const ALL_SCHOOLS = SCHOOLS.map((s) => s.slug);

async function server() {
  const [session, permissions, db, drizzle] = await Promise.all([
    import("@/server/session.server"),
    import("@/server/permissions"),
    import("@/server/db/index.server"),
    import("drizzle-orm"),
  ]);
  return { ...session, ...permissions, db: db.getDb(), schema: db.schema, ...drizzle };
}

/** Who is signed in and what they may do; null when nobody is. */
export const getStaffSession = createServerFn({ method: "GET" }).handler(async () => {
  const { getCurrentUser, contentSchools, admissionsSchools } = await server();
  const user = await getCurrentUser();
  if (!user) return null;
  return {
    userId: user.id,
    email: user.email,
    name: user.name,
    contentSchools: contentSchools(user.memberships, ALL_SCHOOLS),
    admissionsSchools: admissionsSchools(user.memberships, ALL_SCHOOLS),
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
  .inputValidator(schoolInput)
  .handler(async ({ data }): Promise<SchoolContent> => {
    await requireContentAccess(data.school);
    const { loadSchoolContent } = await import("@/server/content.server");
    return loadSchoolContent(data.school, { includeHidden: true });
  });

const text = (max: number) => z.string().trim().max(max);

export const saveAdmissionsText = createServerFn({ method: "POST" })
  .inputValidator(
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
  .inputValidator(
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
  .inputValidator(deleteInput)
  .handler(async ({ data }) => {
    const s = await requireContentAccess(data.school);
    const t = s.schema.newsPosts;
    await s.db.delete(t).where(s.and(s.eq(t.id, data.id), s.eq(t.school, data.school)));
    return { ok: true as const };
  });

export const saveFee = createServerFn({ method: "POST" })
  .inputValidator(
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
  .inputValidator(deleteInput)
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
  .inputValidator(schoolInput.extend({ id: z.uuid(), ...photoDetails }))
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
  .inputValidator((input: unknown) => {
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
    const { saveUpload, removeUpload } = await import("@/server/storage.server");
    const storagePath = `${data.school}/${crypto.randomUUID()}.${EXTENSIONS[data.file.type] ?? "jpg"}`;
    await saveUpload(storagePath, new Uint8Array(await data.file.arrayBuffer()));
    try {
      await s.db.insert(s.schema.galleryPhotos).values({
        school: data.school,
        storagePath,
        contentType: data.file.type,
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
  .inputValidator(deleteInput)
  .handler(async ({ data }) => {
    const s = await requireContentAccess(data.school);
    const t = s.schema.galleryPhotos;
    const [deleted] = await s.db
      .delete(t)
      .where(s.and(s.eq(t.id, data.id), s.eq(t.school, data.school)))
      .returning({ storagePath: t.storagePath });
    if (deleted) {
      const { removeUpload } = await import("@/server/storage.server");
      await removeUpload(deleted.storagePath).catch((error: unknown) =>
        console.warn("Uploaded file cleanup needs attention", error),
      );
    }
    return { ok: true as const };
  });
