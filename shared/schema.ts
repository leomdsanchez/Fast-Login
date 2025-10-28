import { sql } from "drizzle-orm";
import { pgTable, text, varchar, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// B2B Account Schema
export const b2bAccounts = pgTable("b2b_accounts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  cnpj: text("cnpj").notNull().unique(),
  email: text("email").notNull(),
  password: text("password").notNull(),
  companyName: text("company_name").notNull(),
  whatsapp: text("whatsapp"),
});

export const insertB2BAccountSchema = createInsertSchema(b2bAccounts).omit({
  id: true,
});

export type InsertB2BAccount = z.infer<typeof insertB2BAccountSchema>;
export type B2BAccount = typeof b2bAccounts.$inferSelect;

// Widget Configuration Schema
export const widgetConfigurations = pgTable("widget_configurations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  allowedCnaes: text("allowed_cnaes").array().notNull().default(sql`ARRAY[]::text[]`),
  whatsappEnabled: boolean("whatsapp_enabled").notNull().default(false),
  extraFieldsEnabled: boolean("extra_fields_enabled").notNull().default(false),
});

export const insertWidgetConfigurationSchema = createInsertSchema(widgetConfigurations).omit({
  id: true,
});

export type InsertWidgetConfiguration = z.infer<typeof insertWidgetConfigurationSchema>;
export type WidgetConfiguration = typeof widgetConfigurations.$inferSelect;

// CNPJ Validation Request/Response Types
export const cnpjValidationRequestSchema = z.object({
  cnpj: z.string().min(14).max(18),
  email: z.string().email(),
  whatsapp: z.string().optional(),
});

export type CNPJValidationRequest = z.infer<typeof cnpjValidationRequestSchema>;

export const cnpjValidationResponseSchema = z.object({
  valid: z.boolean(),
  message: z.string(),
  companyData: z.object({
    cnpj: z.string(),
    companyName: z.string(),
    cnae: z.string(),
  }).optional(),
  account: z.object({
    email: z.string(),
    password: z.string(),
  }).optional(),
});

export type CNPJValidationResponse = z.infer<typeof cnpjValidationResponseSchema>;

// Legacy user schema (keeping for compatibility)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
