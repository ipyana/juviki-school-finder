ALTER TABLE "content_drafts" DROP CONSTRAINT "content_drafts_photo_path_unique";--> statement-breakpoint
ALTER TABLE "gallery_photos" DROP CONSTRAINT "gallery_photos_storage_path_unique";--> statement-breakpoint
ALTER TABLE "staff_profiles" DROP CONSTRAINT "staff_profiles_photo_path_unique";--> statement-breakpoint
ALTER TABLE "site_assets" ADD COLUMN "name" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "site_assets" ADD COLUMN "removed_at" timestamp with time zone;--> statement-breakpoint
-- Gallery, staff and draft photos join the section pictures in one library.
INSERT INTO "site_assets" ("school", "storage_path", "content_type", "name", "created_at")
SELECT "school", "storage_path", "content_type", left(coalesce(nullif("caption_en", ''), "caption_sw"), 120), "created_at" FROM "gallery_photos"
UNION ALL
SELECT "school", "photo_path", coalesce("photo_content_type", 'image/jpeg'), left("name", 120), "created_at" FROM "staff_profiles" WHERE "photo_path" IS NOT NULL
UNION ALL
SELECT "school", "photo_path", coalesce("photo_content_type", 'image/jpeg'), left(coalesce(nullif("data" ->> 'name', ''), nullif("data" ->> 'caption_en', ''), "data" ->> 'caption_sw', ''), 120), "created_at" FROM "content_drafts" WHERE "photo_path" IS NOT NULL
ON CONFLICT ("storage_path") DO NOTHING;--> statement-breakpoint
ALTER TABLE "content_drafts" ADD CONSTRAINT "content_drafts_photo_path_site_assets_storage_path_fk" FOREIGN KEY ("photo_path") REFERENCES "public"."site_assets"("storage_path") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gallery_photos" ADD CONSTRAINT "gallery_photos_storage_path_site_assets_storage_path_fk" FOREIGN KEY ("storage_path") REFERENCES "public"."site_assets"("storage_path") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_profiles" ADD CONSTRAINT "staff_profiles_photo_path_site_assets_storage_path_fk" FOREIGN KEY ("photo_path") REFERENCES "public"."site_assets"("storage_path") ON DELETE no action ON UPDATE no action;