CREATE TABLE "sites" (
	"slug" text PRIMARY KEY NOT NULL,
	"details" jsonb,
	"is_published" boolean DEFAULT false NOT NULL,
	"published_at" timestamp with time zone,
	"own_address" boolean DEFAULT false NOT NULL,
	"position" integer GENERATED ALWAYS AS IDENTITY (sequence name "sites_position_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sites_slug" CHECK ("sites"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
	CONSTRAINT "sites_details" CHECK ("sites"."details" is not null or "sites"."slug" in ('group', 'riverside', 'juviki'))
);
--> statement-breakpoint
-- The sites there are today. One at a time, so their positions follow this order.
INSERT INTO "sites" ("slug", "is_published", "published_at", "own_address") VALUES ('group', true, now(), true);--> statement-breakpoint
INSERT INTO "sites" ("slug", "is_published", "published_at", "own_address") VALUES ('riverside', true, now(), true);--> statement-breakpoint
INSERT INTO "sites" ("slug", "is_published", "published_at", "own_address") VALUES ('juviki', true, now(), true);--> statement-breakpoint
ALTER TABLE "activity_log" DROP CONSTRAINT "activity_log_school";--> statement-breakpoint
ALTER TABLE "applications" DROP CONSTRAINT "applications_school";--> statement-breakpoint
ALTER TABLE "content_drafts" DROP CONSTRAINT "content_drafts_school";--> statement-breakpoint
ALTER TABLE "enquiries" DROP CONSTRAINT "enquiries_school";--> statement-breakpoint
ALTER TABLE "fee_items" DROP CONSTRAINT "fee_items_school";--> statement-breakpoint
ALTER TABLE "gallery_photos" DROP CONSTRAINT "gallery_photos_school";--> statement-breakpoint
ALTER TABLE "invitations" DROP CONSTRAINT "invitations_school";--> statement-breakpoint
ALTER TABLE "memberships" DROP CONSTRAINT "memberships_school";--> statement-breakpoint
ALTER TABLE "news_posts" DROP CONSTRAINT "news_posts_school";--> statement-breakpoint
ALTER TABLE "school_content" DROP CONSTRAINT "school_content_school";--> statement-breakpoint
ALTER TABLE "section_versions" DROP CONSTRAINT "section_versions_school";--> statement-breakpoint
ALTER TABLE "site_assets" DROP CONSTRAINT "site_assets_school";--> statement-breakpoint
ALTER TABLE "site_pages" DROP CONSTRAINT "site_pages_school";--> statement-breakpoint
ALTER TABLE "site_sections" DROP CONSTRAINT "site_sections_school";--> statement-breakpoint
ALTER TABLE "staff_profiles" DROP CONSTRAINT "staff_profiles_school";--> statement-breakpoint
ALTER TABLE "applications" ADD CONSTRAINT "applications_school_sites_slug_fk" FOREIGN KEY ("school") REFERENCES "public"."sites"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_drafts" ADD CONSTRAINT "content_drafts_school_sites_slug_fk" FOREIGN KEY ("school") REFERENCES "public"."sites"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_school_sites_slug_fk" FOREIGN KEY ("school") REFERENCES "public"."sites"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fee_items" ADD CONSTRAINT "fee_items_school_sites_slug_fk" FOREIGN KEY ("school") REFERENCES "public"."sites"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gallery_photos" ADD CONSTRAINT "gallery_photos_school_sites_slug_fk" FOREIGN KEY ("school") REFERENCES "public"."sites"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_school_sites_slug_fk" FOREIGN KEY ("school") REFERENCES "public"."sites"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_school_sites_slug_fk" FOREIGN KEY ("school") REFERENCES "public"."sites"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "news_posts" ADD CONSTRAINT "news_posts_school_sites_slug_fk" FOREIGN KEY ("school") REFERENCES "public"."sites"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "school_content" ADD CONSTRAINT "school_content_school_sites_slug_fk" FOREIGN KEY ("school") REFERENCES "public"."sites"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "section_versions" ADD CONSTRAINT "section_versions_school_sites_slug_fk" FOREIGN KEY ("school") REFERENCES "public"."sites"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_assets" ADD CONSTRAINT "site_assets_school_sites_slug_fk" FOREIGN KEY ("school") REFERENCES "public"."sites"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_pages" ADD CONSTRAINT "site_pages_school_sites_slug_fk" FOREIGN KEY ("school") REFERENCES "public"."sites"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_sections" ADD CONSTRAINT "site_sections_school_sites_slug_fk" FOREIGN KEY ("school") REFERENCES "public"."sites"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_profiles" ADD CONSTRAINT "staff_profiles_school_sites_slug_fk" FOREIGN KEY ("school") REFERENCES "public"."sites"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "applications" ADD CONSTRAINT "applications_school" CHECK ("applications"."school" <> 'group');--> statement-breakpoint
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_school" CHECK ("enquiries"."school" <> 'group');--> statement-breakpoint
ALTER TABLE "fee_items" ADD CONSTRAINT "fee_items_school" CHECK ("fee_items"."school" <> 'group');--> statement-breakpoint
ALTER TABLE "gallery_photos" ADD CONSTRAINT "gallery_photos_school" CHECK ("gallery_photos"."school" <> 'group');--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_school" CHECK ("invitations"."school" <> 'group');--> statement-breakpoint
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_school" CHECK ("memberships"."school" <> 'group');--> statement-breakpoint
ALTER TABLE "news_posts" ADD CONSTRAINT "news_posts_school" CHECK ("news_posts"."school" <> 'group');--> statement-breakpoint
ALTER TABLE "school_content" ADD CONSTRAINT "school_content_school" CHECK ("school_content"."school" <> 'group');--> statement-breakpoint
ALTER TABLE "staff_profiles" ADD CONSTRAINT "staff_profiles_school" CHECK ("staff_profiles"."school" <> 'group');