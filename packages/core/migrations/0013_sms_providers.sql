CREATE TABLE "sms_providers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"service" text NOT NULL,
	"sender_id" text NOT NULL,
	"api_key_encrypted" text NOT NULL,
	"is_active" boolean DEFAULT false NOT NULL,
	"last_sent_at" timestamp with time zone,
	"last_failed_at" timestamp with time zone,
	"last_error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sms_providers_sender_len" CHECK (char_length("sms_providers"."sender_id") between 1 and 11)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "sms_providers_one_active" ON "sms_providers" USING btree ("is_active") WHERE "sms_providers"."is_active";