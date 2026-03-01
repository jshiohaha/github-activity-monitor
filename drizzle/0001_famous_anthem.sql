ALTER TABLE "feed_items" ADD COLUMN "content_snippet" text;--> statement-breakpoint
ALTER TABLE "feed_items" ADD COLUMN "notified" boolean DEFAULT false;