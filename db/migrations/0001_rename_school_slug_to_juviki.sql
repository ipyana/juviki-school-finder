ALTER TABLE "applications" DROP CONSTRAINT "applications_school";--> statement-breakpoint
ALTER TABLE "enquiries" DROP CONSTRAINT "enquiries_school";--> statement-breakpoint
ALTER TABLE "fee_items" DROP CONSTRAINT "fee_items_school";--> statement-breakpoint
ALTER TABLE "gallery_photos" DROP CONSTRAINT "gallery_photos_school";--> statement-breakpoint
ALTER TABLE "memberships" DROP CONSTRAINT "memberships_school";--> statement-breakpoint
ALTER TABLE "news_posts" DROP CONSTRAINT "news_posts_school";--> statement-breakpoint
ALTER TABLE "school_content" DROP CONSTRAINT "school_content_school";--> statement-breakpoint
UPDATE "applications" SET "school" = 'juviki' WHERE "school" = 'makambako';--> statement-breakpoint
UPDATE "enquiries" SET "school" = 'juviki' WHERE "school" = 'makambako';--> statement-breakpoint
UPDATE "fee_items" SET "school" = 'juviki' WHERE "school" = 'makambako';--> statement-breakpoint
UPDATE "gallery_photos" SET "school" = 'juviki' WHERE "school" = 'makambako';--> statement-breakpoint
UPDATE "memberships" SET "school" = 'juviki' WHERE "school" = 'makambako';--> statement-breakpoint
UPDATE "news_posts" SET "school" = 'juviki' WHERE "school" = 'makambako';--> statement-breakpoint
UPDATE "school_content" SET "school" = 'juviki' WHERE "school" = 'makambako';--> statement-breakpoint
ALTER TABLE "applications" ADD CONSTRAINT "applications_school" CHECK ("applications"."school" in ('riverside', 'juviki'));--> statement-breakpoint
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_school" CHECK ("enquiries"."school" in ('riverside', 'juviki'));--> statement-breakpoint
ALTER TABLE "fee_items" ADD CONSTRAINT "fee_items_school" CHECK ("fee_items"."school" in ('riverside', 'juviki'));--> statement-breakpoint
ALTER TABLE "gallery_photos" ADD CONSTRAINT "gallery_photos_school" CHECK ("gallery_photos"."school" in ('riverside', 'juviki'));--> statement-breakpoint
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_school" CHECK ("memberships"."school" is null or "memberships"."school" in ('riverside', 'juviki'));--> statement-breakpoint
ALTER TABLE "news_posts" ADD CONSTRAINT "news_posts_school" CHECK ("news_posts"."school" in ('riverside', 'juviki'));--> statement-breakpoint
ALTER TABLE "school_content" ADD CONSTRAINT "school_content_school" CHECK ("school_content"."school" in ('riverside', 'juviki'));--> statement-breakpoint
