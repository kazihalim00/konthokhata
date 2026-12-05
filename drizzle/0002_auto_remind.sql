ALTER TABLE "customers" ADD COLUMN "auto_remind" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN "auto_every_days" integer DEFAULT 7 NOT NULL;--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN "telegram_chat_id" text;--> statement-breakpoint
ALTER TABLE "reminders" ADD COLUMN "auto" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "reminders" ADD COLUMN "status" text DEFAULT 'manual' NOT NULL;--> statement-breakpoint
ALTER TABLE "reminders" ADD COLUMN "error" text;