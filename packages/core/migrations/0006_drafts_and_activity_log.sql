CREATE TABLE "activity_log" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "activity_log_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"school" text,
	"action" text NOT NULL,
	"kind" text NOT NULL,
	"key" text NOT NULL,
	"label" jsonb NOT NULL,
	"changes" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"actor_id" text,
	"actor_name" text NOT NULL,
	"actor_email" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "activity_log_school" CHECK ("activity_log"."school" is null or "activity_log"."school" in ('riverside', 'juviki', 'group'))
);
--> statement-breakpoint
CREATE TABLE "content_drafts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school" text NOT NULL,
	"kind" text NOT NULL,
	"key" text NOT NULL,
	"data" jsonb NOT NULL,
	"photo_path" text,
	"photo_content_type" text,
	"revision" uuid DEFAULT gen_random_uuid() NOT NULL,
	"updated_by" text,
	"updated_by_name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "content_drafts_photo_path_unique" UNIQUE("photo_path"),
	CONSTRAINT "content_drafts_school_kind_key_unique" UNIQUE("school","kind","key"),
	CONSTRAINT "content_drafts_school" CHECK ("content_drafts"."school" in ('riverside', 'juviki', 'group')),
	CONSTRAINT "content_drafts_kind" CHECK ("content_drafts"."kind" in ('section', 'admissions', 'news', 'fee', 'photo', 'staff'))
);
--> statement-breakpoint
ALTER TABLE "activity_log" ADD CONSTRAINT "activity_log_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_drafts" ADD CONSTRAINT "content_drafts_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activity_log_school_id_idx" ON "activity_log" USING btree ("school","id");