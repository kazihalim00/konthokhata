ALTER TABLE "transactions" ADD COLUMN "client_ref" text;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_client_ref_unique" UNIQUE("client_ref");