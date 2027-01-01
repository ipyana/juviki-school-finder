CREATE TABLE "site_sections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school" text NOT NULL,
	"key" text NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"content" jsonb,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "site_sections_school_key_unique" UNIQUE("school","key"),
	CONSTRAINT "site_sections_school" CHECK ("site_sections"."school" in ('riverside', 'juviki'))
);
