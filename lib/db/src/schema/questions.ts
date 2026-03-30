import { pgTable, serial, text, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { departmentsTable } from "./departments";

export const questionsTable = pgTable("questions", {
  id: serial("id").primaryKey(),
  departmentId: integer("department_id").references(() => departmentsTable.id, { onDelete: "cascade" }),
  category: text("category").notNull(), // seiri, seiton, seiso, seiketsu, shitsuke
  text: text("text").notNull(),
  maxScore: integer("max_score").notNull().default(10),
  orderIndex: integer("order_index").notNull().default(0),
  isGlobal: boolean("is_global").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertQuestionSchema = createInsertSchema(questionsTable).omit({ id: true, createdAt: true });
export type InsertQuestion = z.infer<typeof insertQuestionSchema>;
export type Question = typeof questionsTable.$inferSelect;
