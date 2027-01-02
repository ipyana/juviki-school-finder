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
import { PHOTO_MAX_BYTES, sniffImageType } from "@juviki/core/cms-validation";
import type { ManagedSchool } from "@juviki/core/schools";
import { VISIT_PERIODS } from "@juviki/core/visits";

import { schoolSlugSchema, siteScopeSchema } from "./site-slugs";

async function server() {
  const [session, permissions, db, drizzle, { loadManagedSchools }] = await Promise.all([
    import("@/server/session.server"),
    import("@juviki/core/permissions"),
    import("@juviki/core/db.server"),
    import("drizzle-orm"),
    import("@juviki/core/sites.server"),
  ]);
  return {
    ...session,
    ...permissions,
    db: db.getDb(),
    schema: db.schema,
    ...drizzle,
    loadManagedSchools,
    allSchools: async () => (await loadManagedSchools()).map((school) => school.slug),
  };
}

/** Who is signed in and what they may do; null when nobody is. */
export const getStaffSession = createServerFn({ method: "GET" }).handler(async () => {
  const s = await server();
  const user = await s.getCurrentUser();
  if (!user) return null;
  const everySchool = await s.loadManagedSchools();
  const slugs = everySchool.map((school) => school.slug);
  const superAdmin = s.isSuperAdmin(user.memberships);
  // The details of a school, a hidden one above all, are only for the people who work on it.
  const schools: ManagedSchool[] = everySchool.filter(
    ({ slug }) => superAdmin || user.memberships.some((m) => m.school === slug),
  );
  const [{ backupCodesLeft, twoStepStarted }, { confirmedPhone }, { smsConfigured }] =
    await Promise.all([
      import("@/server/two-step.server"),
      import("@/server/phones.server"),
      import("@/server/sms-messages.server"),
    ]);
  return {
    userId: user.id,
    twoStep: {
      on: user.twoStepOn,
      /** Has backup codes but never typed the emailed code, so it is still off. */
      unfinished: !user.twoStepOn && (await twoStepStarted(user.id)),
      codesLeft: user.twoStepOn ? await backupCodesLeft(user.id) : 0,
    },
    /** Their confirmed number for SMS, as "255744963858"; null when there is none. */
    phone: await confirmedPhone(user.id),
    canSms: await smsConfigured(),
    email: user.email,
    name: user.name,
    schools,
    contentSchools: s.contentSchools(user.memberships, slugs),
    admissionsSchools: s.admissionsSchools(user.memberships, slugs),
    userAdminSchools: s.userAdminSchools(user.memberships, slugs),
    isSuperAdmin: superAdmin,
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
  const [drafts, { SaveProblem }] = await Promise.all([
    import("@/server/drafts.server"),
    import("@/server/items.server"),
  ]);
  try {
    await run(drafts);
    return { ok: true as const, problem: null };
  } catch (error) {
    if (error instanceof SaveProblem) return { ok: false as const, problem: error.code };
    throw error;
  }
}

/* ---------- Admissions: applications and enquiries ---------- */

export const listApplications = createServerFn({ method: "GET" }).handler(async () => {
  const s = await server();
  const user = await s.requireUser();
  const schools = s.admissionsSchools(user.memberships, await s.allSchools());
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
  const schools = s.admissionsSchools(user.memberships, await s.allSchools());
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

/** The address of a photo in the library. */
const photoUrl = z.string().startsWith("/media/").max(300);

const photoFields = z.object({
  caption_en: text(200),
  caption_sw: text(200),
  sort_order: z.number().int(),
  is_published: z.boolean(),
});

/** Creates or changes a gallery photo; `url` is the library photo it shows. */
export const savePhoto = createServerFn({ method: "POST" })
  .validator(
    schoolInput.extend({
      id: z.uuid().nullable(),
      url: photoUrl,
      ...savingAs,
      ...photoFields.shape,
    }),
  )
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
        row: {
          captionEn: data.caption_en,
          captionSw: data.caption_sw,
          sortOrder: data.sort_order,
          isPublished: data.is_published,
        },
        photoUrl: data.url,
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
  const allSchools = await s.allSchools();
  const admissions = s.admissionsSchools(user.memberships, allSchools);
  const content = s.contentSchools(user.memberships, allSchools);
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

/** Website visits for the dashboard's chart, limited to the sites this person may see. */
export const getVisits = createServerFn({ method: "GET" })
  .validator(z.object({ period: z.enum(VISIT_PERIODS) }))
  .handler(async ({ data }) => {
    const s = await server();
    const user = await s.requireUser();
    const schools = await s.loadManagedSchools();
    const slugs = schools.map((school) => school.slug);
    const allowed = s.visitSites(user.memberships, slugs);
    if (allowed.length === 0) return { points: [], sites: [] };
    const { loadVisits } = await import("@juviki/core/visits.server");
    const { points, visited } = await loadVisits(allowed, data.period);
    // `color` is the site's place among all sites, so its line looks the same to everyone.
    const sites = ["group", ...slugs]
      .map((slug, color) => ({ slug, color }))
      .filter(
        ({ slug }) =>
          allowed.includes(slug) &&
          // A school nobody could visit yet has nothing to show.
          (slug === "group" ||
            visited.includes(slug) ||
            schools.some((school) => school.slug === slug && school.isPublished)),
      );
    return { points, sites };
  });

/* ---------- Pages and sections ---------- */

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

/* ---------- The photo library ---------- */

/** Every photo uploaded to one site, newest first, with where each is used. */
export const getLibrary = createServerFn({ method: "GET" })
  .validator(scopeInput)
  .handler(async ({ data }) => {
    await requireContentAccess(data.scope);
    const { listLibrary } = await import("@/server/photos.server");
    return listLibrary(data.scope);
  });

export type LibraryPhoto = Awaited<ReturnType<typeof getLibrary>>[number];

const EXTENSIONS = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;

const PHOTO_NAME_MAX = 120;

/** Uploads a photo to a site's library and returns its address. Form data: scope, file. */
export const uploadLibraryPhoto = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    if (!(input instanceof FormData)) throw new Error("Expected form data");
    const file = input.get("file");
    if (!(file instanceof File)) throw new Error("No photo was sent");
    if (file.size > PHOTO_MAX_BYTES) throw new Error("Photos must be at most 5 MB");
    return { scope: siteScopeSchema.parse(input.get("scope")), file };
  })
  .handler(async ({ data }) => {
    const { user } = await requireContentAccess(data.scope);
    const bytes = new Uint8Array(await data.file.arrayBuffer());
    // Trust the file's contents, not the type the browser reported.
    const contentType = sniffImageType(bytes);
    if (!contentType) throw new Error("Photos must be JPEG, PNG or WebP");
    const { addPhoto } = await import("@/server/photos.server");
    const url = await addPhoto(user, {
      school: data.scope,
      name: data.file.name
        .replace(/\.[a-z0-9]+$/i, "")
        .trim()
        .slice(0, PHOTO_NAME_MAX),
      bytes,
      contentType,
      extension: EXTENSIONS[contentType],
    });
    return { url };
  });

const libraryPhotoInput = scopeInput.extend({ id: z.uuid() });

export const renameLibraryPhoto = createServerFn({ method: "POST" })
  .validator(libraryPhotoInput.extend({ name: text(PHOTO_NAME_MAX) }))
  .handler(async ({ data }) => {
    const { user } = await requireContentAccess(data.scope);
    const { renamePhoto } = await import("@/server/photos.server");
    return saving(() => renamePhoto(user, { school: data.scope, id: data.id, name: data.name }));
  });

/** Takes a photo out of the library; refused while the website or a draft uses it. */
export const removeLibraryPhoto = createServerFn({ method: "POST" })
  .validator(libraryPhotoInput)
  .handler(async ({ data }) => {
    const { user } = await requireContentAccess(data.scope);
    const { removePhoto } = await import("@/server/photos.server");
    return saving(() => removePhoto(user, { school: data.scope, id: data.id }));
  });

/** Those of some photos visitors can't load yet; a preview carries them to the page itself. */
export const getHiddenPhotos = createServerFn({ method: "POST" })
  .validator(scopeInput.extend({ urls: z.array(photoUrl).max(200) }))
  .handler(async ({ data }) => {
    await requireContentAccess(data.scope);
    const { hiddenPhotos } = await import("@/server/photos.server");
    return hiddenPhotos(data.urls);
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
});

const staffInput = schoolInput
  .extend({
    id: z.uuid().nullable(),
    photo_url: photoUrl.nullable(),
    ...savingAs,
    ...staffFields.shape,
  })
  .refine(needs("name", "role_en", "role_sw"), "Something is missing");

/** Creates or updates a staff profile; `photo_url` is a library photo, or null for none. */
export const saveStaff = createServerFn({ method: "POST" })
  .validator(staffInput)
  .handler(async ({ data }) => {
    const { user } = await requireContentAccess(data.school);
    return saving((d) =>
      d.saveItem(user, {
        kind: "staff",
        school: data.school,
        id: data.id,
        seen: data.draft_revision,
        asDraft: data.as_draft,
        // A draft without a photo means "no photo", not "the photo is unchanged".
        data: { ...staffFields.parse(data), remove_photo: data.photo_url === null },
        row: {
          name: data.name,
          roleEn: data.role_en,
          roleSw: data.role_sw,
          bioEn: data.bio_en,
          bioSw: data.bio_sw,
          sortOrder: data.sort_order,
          isPublished: data.is_published,
        },
        photoUrl: data.photo_url,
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
      place: siteScopeSchema.nullable(),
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
