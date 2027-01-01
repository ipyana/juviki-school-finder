CREATE TABLE "staff_profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school" text NOT NULL,
	"name" text NOT NULL,
	"role_en" text NOT NULL,
	"role_sw" text NOT NULL,
	"bio_en" text DEFAULT '' NOT NULL,
	"bio_sw" text DEFAULT '' NOT NULL,
	"photo_path" text,
	"photo_content_type" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_published" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "staff_profiles_photo_path_unique" UNIQUE("photo_path"),
	CONSTRAINT "staff_profiles_school" CHECK ("staff_profiles"."school" in ('riverside', 'juviki'))
);
--> statement-breakpoint
CREATE INDEX "staff_profiles_school_sort_order_index" ON "staff_profiles" USING btree ("school","sort_order");