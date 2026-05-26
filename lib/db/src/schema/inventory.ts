import { sqliteTable, text } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { projects } from "./projects";
import { sessions } from "./sessions";

export const inventoryItems = sqliteTable("inventory_items", {
  id: text("id").primaryKey(),
  projectId: text("project_id").notNull().references(() => projects.id),
  sessionId: text("session_id").references(() => sessions.id, { onDelete: "set null" }),
  type: text("type").notNull(),
  frameworkId: text("framework_id"),
  title: text("title").notNull(),
  content: text("content").notNull().default("{}"),
  tags: text("tags").notNull().default("[]"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

export type InventoryItem = typeof inventoryItems.$inferSelect;
export type NewInventoryItem = typeof inventoryItems.$inferInsert;
