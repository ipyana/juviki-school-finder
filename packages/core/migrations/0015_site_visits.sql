CREATE TABLE "site_visits" (
	"school" text NOT NULL,
	"day" date NOT NULL,
	"visits" integer NOT NULL,
	CONSTRAINT "site_visits_school_day_pk" PRIMARY KEY("school","day")
);
--> statement-breakpoint
ALTER TABLE "site_visits" ADD CONSTRAINT "site_visits_school_sites_slug_fk" FOREIGN KEY ("school") REFERENCES "public"."sites"("slug") ON DELETE no action ON UPDATE no action;