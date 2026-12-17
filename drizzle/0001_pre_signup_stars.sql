ALTER TABLE "star_delivery" DROP CONSTRAINT "star_delivery_account_id_account_id_fk";
--> statement-breakpoint
ALTER TABLE "membership" DROP CONSTRAINT "membership_account_id_account_id_fk";
--> statement-breakpoint
UPDATE "membership" m SET "account_id" = a."account_id" FROM "account" a WHERE a."id" = m."account_id" AND a."provider_id" = 'github';
--> statement-breakpoint
UPDATE "star_delivery" d SET "account_id" = a."account_id" FROM "account" a WHERE a."id" = d."account_id" AND a."provider_id" = 'github';
