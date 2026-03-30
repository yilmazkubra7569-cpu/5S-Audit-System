import { pgTable, serial, integer, text, date, numeric, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { departmentsTable } from "./departments";

export const auditsTable = pgTable("audits", {
  id: serial("id").primaryKey(),
  departmentId: integer("department_id").notNull().references(() => departmentsTable.id, { onDelete: "cascade" }),
  auditorName: text("auditor_name").notNull(),
  auditDate: date("audit_date").notNull(),
  totalScore: integer("total_score").notNull().default(0),
  maxTotalScore: integer("max_total_score").notNull().default(0),
  scorePercentage: numeric("score_percentage", { precision: 5, scale: 2 }).notNull().default("0"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const auditAnswersTable = pgTable("audit_answers", {
  id: serial("id").primaryKey(),
  auditId: integer("audit_id").notNull().references(() => auditsTable.id, { onDelete: "cascade" }),
  questionId: integer("question_id").notNull(),
  questionText: text("question_text").notNull().default(""),
  questionCategory: text("question_category").notNull().default("seiri"),
  nonConformityCount: integer("non_conformity_count").notNull().default(0),
  score: integer("score").notNull().default(0),
  maxScore: integer("max_score").notNull().default(10),
  notes: text("notes"),
  photos: text("photos").default("[]"), // JSON array of photo URLs
});

export const insertAuditSchema = createInsertSchema(auditsTable).omit({ id: true, createdAt: true });
export const insertAuditAnswerSchema = createInsertSchema(auditAnswersTable).omit({ id: true });
export type InsertAudit = z.infer<typeof insertAuditSchema>;
export type InsertAuditAnswer = z.infer<typeof insertAuditAnswerSchema>;
export type Audit = typeof auditsTable.$inferSelect;
export type AuditAnswer = typeof auditAnswersTable.$inferSelect;
