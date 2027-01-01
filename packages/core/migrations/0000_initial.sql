CREATE TYPE "public"."role" AS ENUM('super_admin', 'school_admin', 'editor', 'admissions_officer');--> statement-breakpoint
CREATE TABLE "accounts" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "applications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school" text NOT NULL,
	"child_name" text NOT NULL,
	"date_of_birth" date NOT NULL,
	"gender" text NOT NULL,
	"class_applying" text NOT NULL,
	"previous_school" text,
	"parent_name" text NOT NULL,
	"relationship" text NOT NULL,
	"phone" text NOT NULL,
	"email" text,
	"address" text NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "applications_school" CHECK ("applications"."school" in ('riverside', 'makambako')),
	CONSTRAINT "applications_gender" CHECK ("applications"."gender" in ('girl', 'boy')),
	CONSTRAINT "applications_child_name_len" CHECK (char_length("applications"."child_name") between 2 and 100),
	CONSTRAINT "applications_parent_name_len" CHECK (char_length("applications"."parent_name") between 2 and 100),
	CONSTRAINT "applications_phone_len" CHECK (char_length("applications"."phone") between 7 and 30),
	CONSTRAINT "applications_address_len" CHECK (char_length("applications"."address") between 2 and 300),
	CONSTRAINT "applications_notes_len" CHECK ("applications"."notes" is null or char_length("applications"."notes") <= 2000)
);
--> statement-breakpoint
CREATE TABLE "enquiries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school" text NOT NULL,
	"parent_name" text NOT NULL,
	"phone" text NOT NULL,
	"email" text,
	"message" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "enquiries_school" CHECK ("enquiries"."school" in ('riverside', 'makambako')),
	CONSTRAINT "enquiries_parent_name_len" CHECK (char_length("enquiries"."parent_name") between 2 and 100),
	CONSTRAINT "enquiries_phone_len" CHECK (char_length("enquiries"."phone") between 7 and 30),
	CONSTRAINT "enquiries_email_len" CHECK ("enquiries"."email" is null or char_length("enquiries"."email") <= 255),
	CONSTRAINT "enquiries_message_len" CHECK (char_length("enquiries"."message") between 5 and 2000)
);
--> statement-breakpoint
CREATE TABLE "fee_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school" text NOT NULL,
	"label_en" text NOT NULL,
	"label_sw" text NOT NULL,
	"amount" numeric(12, 2) NOT NULL,
	"details_en" text DEFAULT '' NOT NULL,
	"details_sw" text DEFAULT '' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_published" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "fee_items_school" CHECK ("fee_items"."school" in ('riverside', 'makambako')),
	CONSTRAINT "fee_items_amount" CHECK ("fee_items"."amount" >= 0)
);
--> statement-breakpoint
CREATE TABLE "gallery_photos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school" text NOT NULL,
	"storage_path" text NOT NULL,
	"content_type" text DEFAULT 'image/jpeg' NOT NULL,
	"caption_en" text DEFAULT '' NOT NULL,
	"caption_sw" text DEFAULT '' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_published" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "gallery_photos_storage_path_unique" UNIQUE("storage_path"),
	CONSTRAINT "gallery_photos_school" CHECK ("gallery_photos"."school" in ('riverside', 'makambako'))
);
--> statement-breakpoint
CREATE TABLE "memberships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"school" text,
	"role" "role" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "memberships_user_school_role" UNIQUE NULLS NOT DISTINCT("user_id","school","role"),
	CONSTRAINT "memberships_school_matches_role" CHECK (("memberships"."role" = 'super_admin') = ("memberships"."school" is null)),
	CONSTRAINT "memberships_school" CHECK ("memberships"."school" is null or "memberships"."school" in ('riverside', 'makambako'))
);
--> statement-breakpoint
CREATE TABLE "news_posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school" text NOT NULL,
	"title_en" text NOT NULL,
	"title_sw" text NOT NULL,
	"body_en" text NOT NULL,
	"body_sw" text NOT NULL,
	"published_on" date DEFAULT current_date NOT NULL,
	"is_published" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "news_posts_school" CHECK ("news_posts"."school" in ('riverside', 'makambako'))
);
--> statement-breakpoint
CREATE TABLE "school_content" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school" text NOT NULL,
	"section" text NOT NULL,
	"title_en" text DEFAULT '' NOT NULL,
	"title_sw" text DEFAULT '' NOT NULL,
	"body_en" text DEFAULT '' NOT NULL,
	"body_sw" text DEFAULT '' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "school_content_school_section_unique" UNIQUE("school","section"),
	CONSTRAINT "school_content_school" CHECK ("school_content"."school" in ('riverside', 'makambako'))
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"token" text NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sessions_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verifications" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "accounts_user_id_idx" ON "accounts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "applications_school_created_idx" ON "applications" USING btree ("school","created_at");--> statement-breakpoint
CREATE INDEX "enquiries_school_created_idx" ON "enquiries" USING btree ("school","created_at");--> statement-breakpoint
CREATE INDEX "news_posts_school_date_idx" ON "news_posts" USING btree ("school","published_on");--> statement-breakpoint
CREATE INDEX "sessions_user_id_idx" ON "sessions" USING btree ("user_id");