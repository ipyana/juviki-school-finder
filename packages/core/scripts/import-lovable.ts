/**
 * One-off copy of the data saved in Lovable Cloud into your own database.
 *
 *   bun run import:lovable -- --from ./lovable-export
 *
 * The folder holds one CSV per table, exported from Lovable Cloud's table view with the header
 * row: enquiries.csv, applications.csv, news_posts.csv, fee_items.csv, gallery_photos.csv,
 * school_content.csv (any that are missing are skipped). Photos go in a `school-photos`
 * subfolder, laid out as in the Lovable bucket (e.g. school-photos/riverside/<file>.jpg).
 *
 * Rows keep their ids, so running it twice does not make duplicates.
 */
import { parse } from "csv-parse/sync";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";

import { getDb } from "../src/db/client.server";
import * as t from "../src/db/schema";
import { saveUpload } from "../src/storage.server";

const { values } = parseArgs({ options: { from: { type: "string" } } });
if (!values.from) {
  console.error("Give --from <folder with the exported CSV files>.");
  process.exit(1);
}
const folder = path.resolve(values.from);
const db = getDb();

type Row = Record<string, string>;

async function readTable(name: string): Promise<Row[]> {
  const file = path.join(folder, `${name}.csv`);
  if (!existsSync(file)) {
    console.log(`- ${name}: no ${name}.csv, skipped`);
    return [];
  }
  return parse(await readFile(file), { columns: true, skip_empty_lines: true, bom: true });
}

const orNull = (v: string | undefined) => (v === undefined || v === "" ? null : v);
const bool = (v: string | undefined) => v === "true" || v === "t" || v === "TRUE";
const time = (v: string | undefined) => (v ? new Date(v) : new Date());
/** Lovable exports use the old school slug "makambako"; it is now "juviki". */
const schoolSlug = (v: string | undefined) => (v === "makambako" ? "juviki" : v!);

function report(name: string, rows: unknown[], inserted: unknown[]) {
  console.log(
    `- ${name}: ${inserted.length} added, ${rows.length - inserted.length} already there`,
  );
}

const enquiries = await readTable("enquiries");
if (enquiries.length) {
  const done = await db
    .insert(t.enquiries)
    .values(
      enquiries.map((r) => ({
        id: r["id"]!,
        school: schoolSlug(r["school"]),
        parentName: r["parent_name"]!,
        phone: r["phone"]!,
        email: orNull(r["email"]),
        message: r["message"]!,
        createdAt: time(r["created_at"]),
      })),
    )
    .onConflictDoNothing()
    .returning({ id: t.enquiries.id });
  report("enquiries", enquiries, done);
}

const applications = await readTable("applications");
if (applications.length) {
  const done = await db
    .insert(t.applications)
    .values(
      applications.map((r) => ({
        id: r["id"]!,
        school: schoolSlug(r["school"]),
        childName: r["child_name"]!,
        dateOfBirth: r["date_of_birth"]!,
        gender: r["gender"]!,
        classApplying: r["class_applying"]!,
        previousSchool: orNull(r["previous_school"]),
        parentName: r["parent_name"]!,
        relationship: r["relationship"]!,
        phone: r["phone"]!,
        email: orNull(r["email"]),
        address: r["address"]!,
        notes: orNull(r["notes"]),
        createdAt: time(r["created_at"]),
      })),
    )
    .onConflictDoNothing()
    .returning({ id: t.applications.id });
  report("applications", applications, done);
}

const content = await readTable("school_content");
if (content.length) {
  const done = await db
    .insert(t.schoolContent)
    .values(
      content.map((r) => ({
        id: r["id"]!,
        school: schoolSlug(r["school"]),
        section: r["section"]!,
        titleEn: r["title_en"] ?? "",
        titleSw: r["title_sw"] ?? "",
        bodyEn: r["body_en"] ?? "",
        bodySw: r["body_sw"] ?? "",
      })),
    )
    .onConflictDoNothing()
    .returning({ id: t.schoolContent.id });
  report("school_content", content, done);
}

const news = await readTable("news_posts");
if (news.length) {
  const done = await db
    .insert(t.newsPosts)
    .values(
      news.map((r) => ({
        id: r["id"]!,
        school: schoolSlug(r["school"]),
        titleEn: r["title_en"]!,
        titleSw: r["title_sw"]!,
        bodyEn: r["body_en"]!,
        bodySw: r["body_sw"]!,
        publishedOn: r["published_on"]!,
        isPublished: bool(r["is_published"]),
        createdAt: time(r["created_at"]),
      })),
    )
    .onConflictDoNothing()
    .returning({ id: t.newsPosts.id });
  report("news_posts", news, done);
}

const fees = await readTable("fee_items");
if (fees.length) {
  const done = await db
    .insert(t.feeItems)
    .values(
      fees.map((r) => ({
        id: r["id"]!,
        school: schoolSlug(r["school"]),
        labelEn: r["label_en"]!,
        labelSw: r["label_sw"]!,
        amount: Number(r["amount"]),
        detailsEn: r["details_en"] ?? "",
        detailsSw: r["details_sw"] ?? "",
        sortOrder: Number(r["sort_order"] ?? 0) || 0,
        isPublished: bool(r["is_published"]),
        createdAt: time(r["created_at"]),
      })),
    )
    .onConflictDoNothing()
    .returning({ id: t.feeItems.id });
  report("fee_items", fees, done);
}

const CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

const photos = await readTable("gallery_photos");
let copied = 0;
let missing = 0;
for (const r of photos) {
  const legacyPath = r["storage_path"]!;
  const storagePath = legacyPath.startsWith("makambako/")
    ? `juviki/${legacyPath.slice("makambako/".length)}`
    : legacyPath;
  // Accept the file from either the old export folder or the new one.
  const source = [
    path.join(folder, "school-photos", legacyPath),
    path.join(folder, "school-photos", storagePath),
  ].find((candidate) => existsSync(candidate));
  if (!source) {
    missing++;
    console.warn(`  photo file not found, row skipped: school-photos/${legacyPath}`);
    continue;
  }
  const contentType = CONTENT_TYPES[path.extname(storagePath).toLowerCase()] ?? "image/jpeg";
  const name = (r["caption_en"] || r["caption_sw"] || "").slice(0, 120);
  await db
    .insert(t.siteAssets)
    .values({ school: schoolSlug(r["school"]), storagePath, contentType, name })
    .onConflictDoNothing();
  const [inserted] = await db
    .insert(t.galleryPhotos)
    .values({
      id: r["id"]!,
      school: schoolSlug(r["school"]),
      storagePath,
      contentType,
      captionEn: r["caption_en"] ?? "",
      captionSw: r["caption_sw"] ?? "",
      sortOrder: Number(r["sort_order"] ?? 0) || 0,
      isPublished: bool(r["is_published"]),
      createdAt: time(r["created_at"]),
    })
    .onConflictDoNothing()
    .returning({ id: t.galleryPhotos.id });
  if (inserted) {
    await saveUpload(storagePath, await readFile(source)).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== "EEXIST") throw error;
    });
    copied++;
  }
}
if (photos.length) {
  console.log(`- gallery_photos: ${copied} added, ${missing} missing files`);
}

console.log("Import finished.");
process.exit(0);
