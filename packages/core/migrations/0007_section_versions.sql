CREATE TABLE "section_versions" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "section_versions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"school" text NOT NULL,
	"key" text NOT NULL,
	"content" jsonb,
	"published_by_name" text,
	"published_at" timestamp with time zone,
	CONSTRAINT "section_versions_school" CHECK ("section_versions"."school" in ('riverside', 'juviki', 'group'))
);
--> statement-breakpoint
CREATE INDEX "section_versions_section_idx" ON "section_versions" USING btree ("school","key","id");