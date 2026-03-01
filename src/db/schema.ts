import { boolean, integer, pgTable, serial, text, timestamp, varchar } from "drizzle-orm/pg-core";

export const feeds = pgTable("feeds", {
  id: serial("id").primaryKey(),
  url: text("url").notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  feedType: varchar("feed_type", { length: 50 }),
  createdAt: timestamp("created_at").defaultNow(),
  lastCheckedAt: timestamp("last_checked_at"),
});

export const feedItems = pgTable("feed_items", {
  id: serial("id").primaryKey(),
  feedId: integer("feed_id")
    .references(() => feeds.id)
    .notNull(),
  guid: text("guid").notNull(),
  title: text("title").notNull(),
  link: text("link").notNull(),
  pubDate: timestamp("pub_date"),
  summary: text("summary"),
  contentSnippet: text("content_snippet"),
  notified: boolean("notified").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});
