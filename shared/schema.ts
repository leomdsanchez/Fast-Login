import { sql } from "drizzle-orm";
import { pgTable, text, varchar, boolean, timestamp, index, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ===================================
// Session Storage
// ===================================

// Session storage table
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// ===================================
// User Authentication
// ===================================

// User table with email/password auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const registerSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(6, "Senha deve ter pelo menos 6 caracteres"),
});

export const loginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(1, "Senha é obrigatória"),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type RegisterData = z.infer<typeof registerSchema>;
export type LoginData = z.infer<typeof loginSchema>;

// ===================================
// Multi-Tenant Widget System
// ===================================

// Widget table - each user can have multiple widgets/forms
export const widgets = pgTable("widgets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ownerId: varchar("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(), // URL-friendly identifier (e.g., /widget/meu-form)
  publicToken: text("public_token").notNull().unique(), // Used for embedding
  allowedCnaes: text("allowed_cnaes").array().notNull().default(sql`ARRAY[]::text[]`),
  requireWhatsapp: boolean("require_whatsapp").notNull().default(false),
  requireEmail: boolean("require_email").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertWidgetSchema = createInsertSchema(widgets).omit({
  id: true,
  slug: true,
  publicToken: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertWidget = z.infer<typeof insertWidgetSchema>;
export type Widget = typeof widgets.$inferSelect;

// Submissions table - B2B registrations submitted through widgets
export const submissions = pgTable("submissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  widgetId: varchar("widget_id").notNull().references(() => widgets.id, { onDelete: "cascade" }),
  cnpj: text("cnpj").notNull(),
  email: text("email").notNull(),
  password: text("password").notNull(), // Auto-generated password
  companyName: text("company_name").notNull(),
  cnae: text("cnae").notNull(),
  whatsapp: text("whatsapp"),
  status: text("status").notNull().default("approved"), // approved, pending, rejected
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertSubmissionSchema = createInsertSchema(submissions).omit({
  id: true,
  createdAt: true,
});

export type InsertSubmission = z.infer<typeof insertSubmissionSchema>;
export type Submission = typeof submissions.$inferSelect;

// ===================================
// CNPJ Validation Request/Response Types
// ===================================

export const cnpjValidationRequestSchema = z.object({
  publicToken: z.string().min(1), // Widget identifier
  cnpj: z.string().min(14).max(18),
  email: z.string().email(),
  whatsapp: z.string().optional(),
});

export type CNPJValidationRequest = z.infer<typeof cnpjValidationRequestSchema>;

export const cnpjValidationResponseSchema = z.object({
  valid: z.boolean(),
  message: z.string(),
  alreadyRegistered: z.boolean().optional(),
  companyData: z.object({
    cnpj: z.string(),
    companyName: z.string(),
    cnae: z.string(),
    email: z.string().optional(),
    phone: z.string().optional(),
  }).optional(),
  account: z.object({
    email: z.string(),
    password: z.string(),
  }).optional(),
});

export type CNPJValidationResponse = z.infer<typeof cnpjValidationResponseSchema>;

// ===================================
// Legacy Tables (For Migration)
// ===================================

// Old B2B Account Schema (to be migrated to submissions)
export const b2bAccounts = pgTable("b2b_accounts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  cnpj: text("cnpj").notNull().unique(),
  email: text("email").notNull(),
  password: text("password").notNull(),
  companyName: text("company_name").notNull(),
  whatsapp: text("whatsapp"),
});

export type B2BAccount = typeof b2bAccounts.$inferSelect;

// Old Widget Configuration Schema (to be migrated to widgets)
export const widgetConfigurations = pgTable("widget_configurations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  allowedCnaes: text("allowed_cnaes").array().notNull().default(sql`ARRAY[]::text[]`),
  whatsappEnabled: boolean("whatsapp_enabled").notNull().default(false),
  extraFieldsEnabled: boolean("extra_fields_enabled").notNull().default(false),
});

export type WidgetConfiguration = typeof widgetConfigurations.$inferSelect;
