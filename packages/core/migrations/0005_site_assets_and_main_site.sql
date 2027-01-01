CREATE TABLE "site_assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school" text NOT NULL,
	"storage_path" text NOT NULL,
	"content_type" text NOT NULL,
	"uploaded_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "site_assets_storage_path_unique" UNIQUE("storage_path"),
	CONSTRAINT "site_assets_school" CHECK ("site_assets"."school" in ('riverside', 'juviki', 'group'))
);
--> statement-breakpoint
ALTER TABLE "site_sections" DROP CONSTRAINT "site_sections_school";--> statement-breakpoint
ALTER TABLE "site_assets" ADD CONSTRAINT "site_assets_uploaded_by_users_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_sections" ADD CONSTRAINT "site_sections_school" CHECK ("site_sections"."school" in ('riverside', 'juviki', 'group'));