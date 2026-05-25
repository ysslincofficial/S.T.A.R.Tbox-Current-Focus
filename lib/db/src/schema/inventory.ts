import { jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { projects } from "./projects";
import { sessions } from "./sessions";

export const inventoryItems = pgTable("inventory_items", {
  id: text("id").primaryKey(),
  projectId: uuid("project_id").notNull().references(() => projects.id),
  sessionId: uuid("session_id").references(() => sessions.id, { onDelete: "set null" }),
  type: text("type").notNull(),
  frameworkId: text("framework_id"),
  title: text("title").notNull(),
  content: jsonb("content").notNull(),
  tags: text("tags").array().notNull().default([]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type InventoryItem = typeof inventoryItems.$inferSelect;
export type NewInventoryItem = typeof inventoryItems.$inferInsert;
