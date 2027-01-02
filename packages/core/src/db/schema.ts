/*
 * The whole database, as Drizzle tables. Change a table here, then run `bun run db:generate`
 * to write the migration into packages/core/migrations; the server applies it with `bun run db:migrate`.
 */
import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import {
  DRAFT_KINDS,
  type ActivityAction,
  type ActivityKind,
  type Change,
  type DraftKind,
} from "../activity";
import type { EmailContent } from "../email-templates";
import { ROLES } from "../roles";
import type { SchoolDetails } from "../schools";
import type { JsonValue, Text } from "../site-content/fields";
import type { PageContent } from "../site-content/pages";
import type { SmsService } from "../sms";
import type { SmsKey } from "../sms-templates";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

/**
 * Which site a row belongs to: a school, or "group" for the main JUVIKI Schools site. The database
 * refuses a site that isn't in `sites`.
 */
const schoolColumn = () =>
  text("school")
    .notNull()
    .references(() => sites.slug);
/** For what only a school can have, not the main site. */
const schoolCheck = (name: string, column: Parameters<typeof sql>[1]) =>
  check(name, sql`${column} <> 'group'`);

/** 'a', 'b' for a check constraint; only for fixed lists in code. */
const quoted = (values: readonly string[]) => values.map((v) => `'${v}'`).join(", ");

/* ---------- Sites ---------- */

/**
 * The main JUVIKI Schools site ("group") and every school. Super admins add schools in the portal;
 * the first two came with the system. Visitors see a school once it is published.
 */
export const sites = pgTable(
  "sites",
  {
    /** In web addresses and in every other table's `school`, so it never changes. */
    slug: text("slug").primaryKey(),
    /** Null for the main site, and for a first school nobody has changed (BUILT_IN_SCHOOLS). */
    details: jsonb("details").$type<SchoolDetails>(),
    isPublished: boolean("is_published").notNull().default(false),
    /** When visitors could first see it. Until then a school added by mistake can be deleted. */
    publishedAt: timestamp("published_at", { withTimezone: true }),
    /** <slug>.juvikischools.ac.tz is set up on the server; until then it is a page of the main address. */
    ownAddress: boolean("own_address").notNull().default(false),
    /** Schools are listed in the order they were added. */
    position: integer("position").notNull().generatedAlwaysAsIdentity(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check("sites_slug", sql`${t.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`),
    check(
      "sites_details",
      sql`${t.details} is not null or ${t.slug} in ('group', 'riverside', 'juviki')`,
    ),
  ],
);

/* ---------- Logins (Better Auth's own tables) ---------- */

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  /** Signing in also asks for an emailed code or a backup code. */
  twoFactorEnabled: boolean("two_factor_enabled").notNull().default(false),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("sessions_user_id_idx").on(t.userId)],
);

export const accounts = pgTable(
  "accounts",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("accounts_user_id_idx").on(t.userId)],
);

export const verifications = pgTable("verifications", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/**
 * Two-step sign-in, for people who turned it on or started to: their backup codes (encrypted) and
 * how often a wrong code was typed. `secret` is for authenticator apps, which aren't offered.
 */
export const twoFactors = pgTable("two_factors", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  secret: text("secret").notNull(),
  backupCodes: text("backup_codes").notNull(),
  verified: boolean("verified").default(true),
  failedVerificationCount: integer("failed_verification_count").default(0),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
});

/**
 * Browsers each person has signed in from, recognised by a cookie. Signing in from one that is not
 * here sends them an email. Only a hash of the cookie is stored.
 */
export const knownDevices = pgTable(
  "known_devices",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: createdAt(),
  },
  (t) => [unique().on(t.userId, t.tokenHash)],
);

/**
 * Staff phone numbers, for SMS, as "255744963858". `phone` is set once a code sent to it was typed
 * back; a new number waits in `newPhone` until then, so the old one keeps working.
 */
export const userPhones = pgTable("user_phones", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  phone: text("phone"),
  newPhone: text("new_phone"),
  codeHash: text("code_hash"),
  codeExpiresAt: timestamp("code_expires_at", { withTimezone: true }),
  /** Codes typed for `newPhone` so far, to stop guessing. */
  codeTries: integer("code_tries").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/* ---------- Roles ---------- */

export { ROLES };
export const roleEnum = pgEnum("role", ROLES);

/**
 * What each person may do. A super admin row has no school (it covers every school);
 * every other role is tied to one school.
 */
export const memberships = pgTable(
  "memberships",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    school: text("school").references(() => sites.slug),
    role: roleEnum("role").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    unique("memberships_user_school_role").on(t.userId, t.school, t.role).nullsNotDistinct(),
    check(
      "memberships_school_matches_role",
      sql`(${t.role} = 'super_admin') = (${t.school} is null)`,
    ),
    check("memberships_school", sql`${t.school} <> 'group'`),
  ],
);

/**
 * A pending invitation to join the portal. Only a hash of the emailed token is stored, so a
 * database copy can't be used to accept invitations.
 */
export const invitations = pgTable(
  "invitations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    name: text("name").notNull().default(""),
    school: text("school").references(() => sites.slug),
    role: roleEnum("role").notNull(),
    tokenHash: text("token_hash").notNull().unique(),
    invitedBy: text("invited_by").references(() => users.id, { onDelete: "set null" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index("invitations_email_idx").on(t.email),
    check(
      "invitations_school_matches_role",
      sql`(${t.role} = 'super_admin') = (${t.school} is null)`,
    ),
    check("invitations_school", sql`${t.school} <> 'group'`),
  ],
);

/* ---------- Email ---------- */

/**
 * Mail servers the portal can send through. At most one is active; super admins switch between
 * them in the portal. The password is encrypted (src/secrets.server.ts) and never sent to a browser.
 */
export const emailProviders = pgTable(
  "email_providers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    host: text("host").notNull(),
    port: integer("port").notNull(),
    /** "starttls" upgrades a plain connection (port 587); "tls" is encrypted from the start (465). */
    security: text("security").$type<"starttls" | "tls">().notNull(),
    username: text("username").notNull(),
    passwordEncrypted: text("password_encrypted").notNull(),
    fromName: text("from_name").notNull(),
    fromAddress: text("from_address").notNull(),
    isActive: boolean("is_active").notNull().default(false),
    /** How the last emails went, so a provider that is down shows up in the portal. */
    lastSentAt: timestamp("last_sent_at", { withTimezone: true }),
    lastFailedAt: timestamp("last_failed_at", { withTimezone: true }),
    lastError: text("last_error"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check("email_providers_security", sql`${t.security} in ('starttls', 'tls')`),
    check("email_providers_port", sql`${t.port} between 1 and 65535`),
    uniqueIndex("email_providers_one_active")
      .on(t.isActive)
      .where(sql`${t.isActive}`),
  ],
);

/** Changed wording of the emails in src/email-templates.ts. No row means the built-in wording. */
export const emailTemplates = pgTable("email_templates", {
  key: text("key").primaryKey(),
  content: jsonb("content").$type<EmailContent>().notNull(),
  updatedAt: updatedAt(),
});

/* ---------- SMS ---------- */

/**
 * Accounts at SMS companies. Works like `email_providers`: at most one is active, and the key is
 * encrypted and never sent to a browser.
 */
export const smsProviders = pgTable(
  "sms_providers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    /** Which company's API to use (src/sms.ts). */
    service: text("service").$type<SmsService>().notNull(),
    /** The name people see the SMS come from, approved by the company. */
    senderId: text("sender_id").notNull(),
    apiKeyEncrypted: text("api_key_encrypted").notNull(),
    isActive: boolean("is_active").notNull().default(false),
    /** How the last SMS went; "sent" means the company accepted it. */
    lastSentAt: timestamp("last_sent_at", { withTimezone: true }),
    lastFailedAt: timestamp("last_failed_at", { withTimezone: true }),
    lastError: text("last_error"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check("sms_providers_sender_len", sql`char_length(${t.senderId}) between 1 and 11`),
    uniqueIndex("sms_providers_one_active")
      .on(t.isActive)
      .where(sql`${t.isActive}`),
  ],
);

/** Changed wording of the SMS in src/sms-templates.ts. No row means the built-in wording. */
export const smsTemplates = pgTable("sms_templates", {
  key: text("key").primaryKey(),
  content: text("content").notNull(),
  updatedAt: updatedAt(),
});

/**
 * Every SMS the portal sent, without its text, to limit how many go out: each one costs money.
 * Tests from the Providers page aren't counted. Rows are deleted after 90 days.
 */
export const smsSends = pgTable(
  "sms_sends",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    template: text("template").$type<SmsKey>().notNull(),
    phone: text("phone").notNull(),
    /** Whose account it was about; null for an invitation. */
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    /** "sent", or why it failed. Null while it is being sent. */
    outcome: text("outcome"),
    createdAt: createdAt(),
  },
  (t) => [index("sms_sends_created_idx").on(t.createdAt)],
);

/* ---------- Backups ---------- */

/**
 * How the nightly copy outside the server is going. deploy/offsite-backup/offsite.sh writes it with
 * SQL of its own, so change both together. No row until that container has run once.
 */
export const backupStatus = pgTable("backup_status", {
  name: text("name").primaryKey(),
  lastSuccessAt: timestamp("last_success_at", { withTimezone: true }),
  lastFailedAt: timestamp("last_failed_at", { withTimezone: true }),
  /** The first failure since the last good backup. */
  failingSince: timestamp("failing_since", { withTimezone: true }),
  /** When super admins were emailed about it; cleared by the next good backup. */
  alertedAt: timestamp("alerted_at", { withTimezone: true }),
});

/* ---------- Website visits ---------- */

/** How many visits each site had on each day in Tanzania; nothing about who came. See visits.ts. */
export const siteVisits = pgTable(
  "site_visits",
  {
    /** A school slug, or "group" for the main site. */
    school: schoolColumn(),
    day: date("day", { mode: "string" }).notNull(),
    visits: integer("visits").notNull(),
  },
  (t) => [primaryKey({ columns: [t.school, t.day] })],
);

/* ---------- What visitors send ---------- */

/** When the school's staff were emailed about it; null while that is still to be done. */
const staffNotifiedAt = () => timestamp("staff_notified_at", { withTimezone: true });

export const enquiries = pgTable(
  "enquiries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    school: schoolColumn(),
    parentName: text("parent_name").notNull(),
    phone: text("phone").notNull(),
    email: text("email"),
    message: text("message").notNull(),
    staffNotifiedAt: staffNotifiedAt(),
    createdAt: createdAt(),
  },
  (t) => [
    schoolCheck("enquiries_school", t.school),
    check("enquiries_parent_name_len", sql`char_length(${t.parentName}) between 2 and 100`),
    check("enquiries_phone_len", sql`char_length(${t.phone}) between 7 and 30`),
    check("enquiries_email_len", sql`${t.email} is null or char_length(${t.email}) <= 255`),
    check("enquiries_message_len", sql`char_length(${t.message}) between 5 and 2000`),
    index("enquiries_school_created_idx").on(t.school, t.createdAt),
  ],
);

export const applications = pgTable(
  "applications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    school: schoolColumn(),
    childName: text("child_name").notNull(),
    dateOfBirth: date("date_of_birth", { mode: "string" }).notNull(),
    gender: text("gender").notNull(),
    classApplying: text("class_applying").notNull(),
    previousSchool: text("previous_school"),
    parentName: text("parent_name").notNull(),
    relationship: text("relationship").notNull(),
    phone: text("phone").notNull(),
    email: text("email"),
    address: text("address").notNull(),
    notes: text("notes"),
    staffNotifiedAt: staffNotifiedAt(),
    createdAt: createdAt(),
  },
  (t) => [
    schoolCheck("applications_school", t.school),
    check("applications_gender", sql`${t.gender} in ('girl', 'boy')`),
    check("applications_child_name_len", sql`char_length(${t.childName}) between 2 and 100`),
    check("applications_parent_name_len", sql`char_length(${t.parentName}) between 2 and 100`),
    check("applications_phone_len", sql`char_length(${t.phone}) between 7 and 30`),
    check("applications_address_len", sql`char_length(${t.address}) between 2 and 300`),
    check("applications_notes_len", sql`${t.notes} is null or char_length(${t.notes}) <= 2000`),
    index("applications_school_created_idx").on(t.school, t.createdAt),
  ],
);

/* ---------- Website content staff edit ---------- */

export const schoolContent = pgTable(
  "school_content",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    school: schoolColumn(),
    section: text("section").notNull(),
    titleEn: text("title_en").notNull().default(""),
    titleSw: text("title_sw").notNull().default(""),
    bodyEn: text("body_en").notNull().default(""),
    bodySw: text("body_sw").notNull().default(""),
    updatedAt: updatedAt(),
  },
  (t) => [schoolCheck("school_content_school", t.school), unique().on(t.school, t.section)],
);

/**
 * On/off switch and saved wording for each website section (keys in src/site-sections.ts).
 * No row means the section is on with its built-in wording.
 */
export const siteSections = pgTable(
  "site_sections",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    school: schoolColumn(),
    key: text("key").notNull(),
    enabled: boolean("enabled").notNull().default(true),
    content: jsonb("content").$type<JsonValue>(),
    updatedAt: updatedAt(),
  },
  (t) => [unique().on(t.school, t.key)],
);

/**
 * The photo library: every photo uploaded in the portal, for any use, once. Sections, extra pages,
 * versions and drafts hold its address ("/media/..."); the gallery, staff profiles and drafts of
 * them point at `storagePath`. Visitors can load only the photos published content uses
 * (`livePhotoUses` in content.server.ts).
 */
export const siteAssets = pgTable("site_assets", {
  id: uuid("id").primaryKey().defaultRandom(),
  /** A school slug, or "group" for the main site. */
  school: schoolColumn(),
  storagePath: text("storage_path").notNull().unique(),
  contentType: text("content_type").notNull(),
  /** What staff call it, to find it again; starts as the file's name. */
  name: text("name").notNull().default(""),
  /** Taken out of the library, but kept because an earlier version of something shows it. */
  removedAt: timestamp("removed_at", { withTimezone: true }),
  uploadedBy: text("uploaded_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
});

export const newsPosts = pgTable(
  "news_posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    school: schoolColumn(),
    titleEn: text("title_en").notNull(),
    titleSw: text("title_sw").notNull(),
    bodyEn: text("body_en").notNull(),
    bodySw: text("body_sw").notNull(),
    publishedOn: date("published_on", { mode: "string" })
      .notNull()
      .default(sql`current_date`),
    isPublished: boolean("is_published").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [
    schoolCheck("news_posts_school", t.school),
    index("news_posts_school_date_idx").on(t.school, t.publishedOn),
  ],
);

export const feeItems = pgTable(
  "fee_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    school: schoolColumn(),
    labelEn: text("label_en").notNull(),
    labelSw: text("label_sw").notNull(),
    amount: numeric("amount", { precision: 12, scale: 2, mode: "number" }).notNull(),
    detailsEn: text("details_en").notNull().default(""),
    detailsSw: text("details_sw").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
    isPublished: boolean("is_published").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [
    schoolCheck("fee_items_school", t.school),
    check("fee_items_amount", sql`${t.amount} >= 0`),
  ],
);

export const galleryPhotos = pgTable(
  "gallery_photos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    school: schoolColumn(),
    /** A photo in the library, e.g. "riverside/<uuid>-sports-day.jpg". */
    storagePath: text("storage_path")
      .notNull()
      .references(() => siteAssets.storagePath),
    contentType: text("content_type").notNull().default("image/jpeg"),
    captionEn: text("caption_en").notNull().default(""),
    captionSw: text("caption_sw").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
    isPublished: boolean("is_published").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [schoolCheck("gallery_photos_school", t.school)],
);

/** Staff shown on a school's "Our team" section. Contact details stay out: this is public. */
export const staffProfiles = pgTable(
  "staff_profiles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    school: schoolColumn(),
    name: text("name").notNull(),
    roleEn: text("role_en").notNull(),
    roleSw: text("role_sw").notNull(),
    bioEn: text("bio_en").notNull().default(""),
    bioSw: text("bio_sw").notNull().default(""),
    /** A photo in the library; null for no photo. */
    photoPath: text("photo_path").references(() => siteAssets.storagePath),
    photoContentType: text("photo_content_type"),
    sortOrder: integer("sort_order").notNull().default(0),
    isPublished: boolean("is_published").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [schoolCheck("staff_profiles_school", t.school), index().on(t.school, t.sortOrder)],
);

/**
 * Extra pages staff add to a website, at /<school>/<slug> or, on the main site, /pages/<slug>.
 * Menus link to a page by its id, so its address can change.
 */
export const sitePages = pgTable(
  "site_pages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** A school slug, or "group" for the main site. */
    school: schoolColumn(),
    slug: text("slug").notNull(),
    content: jsonb("content").$type<PageContent>().notNull(),
    isPublished: boolean("is_published").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check("site_pages_slug", sql`${t.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`),
    unique().on(t.school, t.slug),
  ],
);

/* ---------- Drafts and the activity log ---------- */

/**
 * Changes staff have saved but not published. The website never reads this table: the live rows
 * above stay as they are until someone presses Publish, which saves the live row and removes the
 * draft. There is at most one draft per item, shared by everyone who may edit it.
 */
export const contentDrafts = pgTable(
  "content_drafts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** A school slug, or "group" for the main site. */
    school: schoolColumn(),
    kind: text("kind").$type<DraftKind>().notNull(),
    /** The section key, "admissions", or the item's id (also the id it gets when first published). */
    key: text("key").notNull(),
    /** The editing form's values; may be incomplete. */
    data: jsonb("data").$type<{ [key: string]: JsonValue }>().notNull(),
    /** The photo chosen for a gallery photo or staff profile. */
    photoPath: text("photo_path").references(() => siteAssets.storagePath),
    photoContentType: text("photo_content_type"),
    /** Changes on every save, so nobody overwrites a draft they haven't seen. */
    revision: uuid("revision").notNull().defaultRandom(),
    updatedBy: text("updated_by").references(() => users.id, { onDelete: "set null" }),
    updatedByName: text("updated_by_name").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check("content_drafts_kind", sql`${t.kind} in (${sql.raw(quoted(DRAFT_KINDS))})`),
    unique().on(t.school, t.kind, t.key),
  ],
);

/**
 * Every wording of a website section that has been published, so staff can go back to one. The
 * newest row is what the website shows. Kept since this table was added; the first publish of a
 * section also keeps what was there before it, without a name or date. Extra pages keep theirs
 * here too, under "page:<id>".
 */
export const sectionVersions = pgTable(
  "section_versions",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    school: schoolColumn(),
    key: text("key").notNull(),
    /** Null for the built-in content. */
    content: jsonb("content").$type<JsonValue>(),
    publishedByName: text("published_by_name"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
  },
  (t) => [index("section_versions_section_idx").on(t.school, t.key, t.id)],
);

/**
 * Who changed what and when. Rows are only ever added, in the same transaction as the change.
 * Names are copied in, so the history still reads properly after an account or item is gone.
 */
export const activityLog = pgTable(
  "activity_log",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    /**
     * A school slug, "group" for the main site, or null for super admin roles. Not checked against
     * `sites`, because the log outlives a school that is deleted.
     */
    school: text("school"),
    action: text("action").$type<ActivityAction>().notNull(),
    kind: text("kind").$type<ActivityKind>().notNull(),
    key: text("key").notNull(),
    /** The item's name when it was changed. */
    label: jsonb("label").$type<Text>().notNull(),
    changes: jsonb("changes").$type<Change[]>().notNull().default([]),
    actorId: text("actor_id").references(() => users.id, { onDelete: "set null" }),
    actorName: text("actor_name").notNull(),
    actorEmail: text("actor_email").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("activity_log_school_id_idx").on(t.school, t.id)],
);

export type { Role } from "../roles";
export type ContentDraft = typeof contentDrafts.$inferSelect;
export type Enquiry = typeof enquiries.$inferSelect;
export type Application = typeof applications.$inferSelect;
export type EmailProvider = typeof emailProviders.$inferSelect;
export type SmsProvider = typeof smsProviders.$inferSelect;
export type Invitation = typeof invitations.$inferSelect;
export type StaffProfile = typeof staffProfiles.$inferSelect;
export type SiteAsset = typeof siteAssets.$inferSelect;
export type SiteSectionRow = typeof siteSections.$inferSelect;
export type SchoolContentRow = typeof schoolContent.$inferSelect;
export type NewsPost = typeof newsPosts.$inferSelect;
export type FeeItem = typeof feeItems.$inferSelect;
export type GalleryPhoto = typeof galleryPhotos.$inferSelect;
