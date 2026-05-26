import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const scrapedPages = sqliteTable("scraped_pages", {
  id: text("id").primaryKey(),
  url: text("url").notNull().unique(),
  title: text("title").notNull(),
  fullText: text("full_text").notNull(),
  wordCount: integer("word_count").notNull().default(0),
  charCount: integer("char_count").notNull().default(0),
  contentType: text("content_type"),
  images: text("images").notNull().default("[]"),
  audio: text("audio").notNull().default("[]"),
  videos: text("videos").notNull().default("[]"),
  scrapedAt: text("scraped_at").notNull().default(sql`(datetime('now'))`),
});

export type ScrapedPage = typeof scrapedPages.$inferSelect;
export type NewScrapedPage = typeof scrapedPages.$inferInsert;
