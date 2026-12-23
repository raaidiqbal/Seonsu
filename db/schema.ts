import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull(),
  displayName: text("display_name").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const sessions = sqliteTable("sessions", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: text("expires_at").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [index("idx_sessions_user_id").on(table.userId), index("idx_sessions_expires_at").on(table.expiresAt)]);

export const recoveryPrograms = sqliteTable("recovery_programs", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  protocolId: text("protocol_id").notNull(),
  protocolVersion: text("protocol_version").notNull(),
  injury: text("injury").notNull(),
  side: text("side").notNull(),
  sport: text("sport").notNull(),
  age: text("age"),
  area: text("area"),
  severity: text("severity"),
  duration: text("duration"),
  sampleData: integer("sample_data", { mode: "boolean" }).notNull().default(false),
  phaseStartedAt: text("phase_started_at"),
  phaseIndex: integer("phase_index").notNull().default(1),
  startedAt: text("started_at").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [uniqueIndex("ux_recovery_programs_user_id").on(table.userId)]);

export const checkIns = sqliteTable("check_ins", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  programId: text("program_id").notNull().references(() => recoveryPrograms.id, { onDelete: "cascade" }),
  entryDate: text("entry_date").notNull(),
  pain: integer("pain").notNull(),
  swelling: text("swelling").notNull(),
  confidence: integer("confidence").notNull(),
  note: text("note").notNull().default(""),
  responseLevel: text("response_level").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("ux_check_ins_program_date").on(table.programId, table.entryDate),
]);

export const exerciseCompletions = sqliteTable("exercise_completions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  programId: text("program_id").notNull().references(() => recoveryPrograms.id, { onDelete: "cascade" }),
  exerciseId: text("exercise_id").notNull(),
  completedDate: text("completed_date").notNull(),
  completedAt: text("completed_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("ux_exercise_completion").on(table.programId, table.exerciseId, table.completedDate),
  index("idx_exercise_completions_program_date").on(table.programId, table.completedDate),
]);

export const milestoneCompletions = sqliteTable("milestone_completions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  programId: text("program_id").notNull().references(() => recoveryPrograms.id, { onDelete: "cascade" }),
  phaseIndex: integer("phase_index").notNull(),
  milestoneIndex: integer("milestone_index").notNull(),
  completed: integer("completed", { mode: "boolean" }).notNull().default(false),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("ux_milestone_completion").on(table.programId, table.phaseIndex, table.milestoneIndex),
  index("idx_milestones_program_phase").on(table.programId, table.phaseIndex),
]);

export const auditEvents = sqliteTable("audit_events", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  programId: text("program_id").notNull().references(() => recoveryPrograms.id, { onDelete: "cascade" }),
  actorId: text("actor_id").notNull(),
  eventType: text("event_type").notNull(),
  metadataJson: text("metadata_json").notNull().default("{}"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [index("idx_audit_events_program_created").on(table.programId, table.createdAt)]);
