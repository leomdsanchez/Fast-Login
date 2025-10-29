import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import { eq, and } from "drizzle-orm";
import { db } from "./db";
import type {
  User,
  InsertUser,
  Widget,
  InsertWidget,
  Submission,
  InsertSubmission,
  B2BAccount,
  WidgetConfiguration,
} from "@shared/schema";
import * as schema from "@shared/schema";

// Generate a random public token for widgets
function generatePublicToken(): string {
  return `widget_${randomUUID().replace(/-/g, '')}`;
}

// Generate URL-friendly slug from widget name
function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD") // Decompose accented characters
    .replace(/[\u0300-\u036f]/g, "") // Remove diacritics
    .replace(/[^a-z0-9]+/g, "-") // Replace non-alphanumeric with hyphens
    .replace(/^-+|-+$/g, "") // Remove leading/trailing hyphens
    + "-" + randomUUID().slice(0, 6); // Add unique suffix
}

export interface IStorage {
  // ===================================
  // User Auth Methods
  // ===================================
  getUserById(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(email: string, password: string): Promise<User>;

  // ===================================
  // Widget Methods (Multi-Tenant)
  // ===================================
  createWidget(widget: InsertWidget): Promise<Widget>;
  getWidgetById(id: string): Promise<Widget | undefined>;
  getWidgetBySlug(slug: string): Promise<Widget | undefined>;
  getWidgetByToken(publicToken: string): Promise<Widget | undefined>;
  getWidgetsByOwner(ownerId: string): Promise<Widget[]>;
  updateWidget(id: string, updates: Partial<InsertWidget>): Promise<Widget | undefined>;
  deleteWidget(id: string): Promise<boolean>;

  // ===================================
  // Submission Methods
  // ===================================
  createSubmission(submission: InsertSubmission): Promise<Submission>;
  getSubmissionsByWidget(widgetId: string): Promise<Submission[]>;
  getSubmissionsByOwner(ownerId: string): Promise<Submission[]>;
  getSubmissionByCnpj(widgetId: string, cnpj: string): Promise<Submission | undefined>;

  // ===================================
  // Legacy Methods (For Migration)
  // ===================================
  getB2BAccountByCnpj(cnpj: string): Promise<B2BAccount | undefined>;
  getConfiguration(): Promise<WidgetConfiguration | undefined>;
  updateConfiguration(updates: Partial<WidgetConfiguration>): Promise<WidgetConfiguration>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private usersByEmail: Map<string, string>; // email -> userId index
  private widgets: Map<string, Widget>;
  private submissions: Map<string, Submission>;
  private b2bAccounts: Map<string, B2BAccount>;
  private configuration: WidgetConfiguration | null;

  // Indexes for faster lookups
  private widgetsByOwner: Map<string, Set<string>>;
  private widgetsBySlug: Map<string, string>;
  private widgetsByToken: Map<string, string>;
  private submissionsByWidget: Map<string, Set<string>>;

  constructor() {
    this.users = new Map();
    this.usersByEmail = new Map();
    this.widgets = new Map();
    this.submissions = new Map();
    this.b2bAccounts = new Map();
    
    // Initialize indexes
    this.widgetsByOwner = new Map();
    this.widgetsBySlug = new Map();
    this.widgetsByToken = new Map();
    this.submissionsByWidget = new Map();
    
    // Initialize with default global configuration
    this.configuration = {
      id: randomUUID(),
      allowedCnaes: [],
      whatsappEnabled: false,
      extraFieldsEnabled: false,
    };
  }

  // ===================================
  // User Auth Methods
  // ===================================

  async getUserById(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const userId = this.usersByEmail.get(email.toLowerCase());
    return userId ? this.users.get(userId) : undefined;
  }

  async createUser(email: string, password: string): Promise<User> {
    const id = randomUUID();
    const passwordHash = await bcrypt.hash(password, 10);
    
    const user: User = {
      id,
      email: email.toLowerCase(),
      passwordHash,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    this.users.set(id, user);
    this.usersByEmail.set(email.toLowerCase(), id);
    return user;
  }

  // ===================================
  // Widget Methods
  // ===================================

  async createWidget(insertWidget: InsertWidget): Promise<Widget> {
    const id = randomUUID();
    const slug = generateSlug(insertWidget.name);
    const publicToken = generatePublicToken();
    
    const widget: Widget = {
      id,
      slug,
      publicToken,
      ownerId: insertWidget.ownerId,
      name: insertWidget.name,
      allowedCnaes: insertWidget.allowedCnaes || [],
      requireWhatsapp: insertWidget.requireWhatsapp || false,
      requireEmail: insertWidget.requireEmail || true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    this.widgets.set(id, widget);
    
    // Update indexes
    if (!this.widgetsByOwner.has(widget.ownerId)) {
      this.widgetsByOwner.set(widget.ownerId, new Set());
    }
    this.widgetsByOwner.get(widget.ownerId)!.add(id);
    this.widgetsBySlug.set(slug, id);
    this.widgetsByToken.set(publicToken, id);
    
    return widget;
  }

  async getWidgetById(id: string): Promise<Widget | undefined> {
    return this.widgets.get(id);
  }

  async getWidgetBySlug(slug: string): Promise<Widget | undefined> {
    const widgetId = this.widgetsBySlug.get(slug);
    return widgetId ? this.widgets.get(widgetId) : undefined;
  }

  async getWidgetByToken(publicToken: string): Promise<Widget | undefined> {
    const widgetId = this.widgetsByToken.get(publicToken);
    return widgetId ? this.widgets.get(widgetId) : undefined;
  }

  async getWidgetsByOwner(ownerId: string): Promise<Widget[]> {
    const widgetIds = this.widgetsByOwner.get(ownerId);
    if (!widgetIds) return [];
    
    return Array.from(widgetIds)
      .map(id => this.widgets.get(id))
      .filter((w): w is Widget => w !== undefined);
  }

  async updateWidget(id: string, updates: Partial<InsertWidget>): Promise<Widget | undefined> {
    const widget = this.widgets.get(id);
    if (!widget) return undefined;
    
    const updatedWidget: Widget = {
      ...widget,
      ...updates,
      updatedAt: new Date(),
    };
    
    this.widgets.set(id, updatedWidget);
    return updatedWidget;
  }

  async deleteWidget(id: string): Promise<boolean> {
    const widget = this.widgets.get(id);
    if (!widget) return false;
    
    // Clean up indexes
    this.widgetsByOwner.get(widget.ownerId)?.delete(id);
    this.widgetsBySlug.delete(widget.slug);
    this.widgetsByToken.delete(widget.publicToken);
    
    // Delete all submissions for this widget
    const submissionIds = this.submissionsByWidget.get(id);
    if (submissionIds) {
      submissionIds.forEach(subId => this.submissions.delete(subId));
      this.submissionsByWidget.delete(id);
    }
    
    this.widgets.delete(id);
    return true;
  }

  // ===================================
  // Submission Methods
  // ===================================

  async createSubmission(insertSubmission: InsertSubmission): Promise<Submission> {
    const id = randomUUID();
    
    const submission: Submission = {
      id,
      widgetId: insertSubmission.widgetId,
      cnpj: insertSubmission.cnpj,
      email: insertSubmission.email,
      password: insertSubmission.password,
      companyName: insertSubmission.companyName,
      cnae: insertSubmission.cnae,
      whatsapp: insertSubmission.whatsapp || null,
      status: insertSubmission.status || "approved",
      createdAt: new Date(),
    };
    
    this.submissions.set(id, submission);
    
    // Update index
    if (!this.submissionsByWidget.has(submission.widgetId)) {
      this.submissionsByWidget.set(submission.widgetId, new Set());
    }
    this.submissionsByWidget.get(submission.widgetId)!.add(id);
    
    return submission;
  }

  async getSubmissionsByWidget(widgetId: string): Promise<Submission[]> {
    const submissionIds = this.submissionsByWidget.get(widgetId);
    if (!submissionIds) return [];
    
    return Array.from(submissionIds)
      .map(id => this.submissions.get(id))
      .filter((s): s is Submission => s !== undefined);
  }

  async getSubmissionsByOwner(ownerId: string): Promise<Submission[]> {
    const widgets = await this.getWidgetsByOwner(ownerId);
    const allSubmissions: Submission[] = [];
    
    for (const widget of widgets) {
      const submissions = await this.getSubmissionsByWidget(widget.id);
      allSubmissions.push(...submissions);
    }
    
    return allSubmissions;
  }

  async getSubmissionByCnpj(widgetId: string, cnpj: string): Promise<Submission | undefined> {
    const submissions = await this.getSubmissionsByWidget(widgetId);
    return submissions.find(s => s.cnpj === cnpj);
  }

  // ===================================
  // Legacy Methods (For Compatibility)
  // ===================================

  async getB2BAccountByCnpj(cnpj: string): Promise<B2BAccount | undefined> {
    return Array.from(this.b2bAccounts.values()).find(
      (account) => account.cnpj === cnpj,
    );
  }

  async getConfiguration(): Promise<WidgetConfiguration | undefined> {
    return this.configuration || undefined;
  }

  async updateConfiguration(
    updates: Partial<WidgetConfiguration>,
  ): Promise<WidgetConfiguration> {
    if (!this.configuration) {
      this.configuration = {
        id: randomUUID(),
        allowedCnaes: [],
        whatsappEnabled: false,
        extraFieldsEnabled: false,
      };
    }

    this.configuration = {
      ...this.configuration,
      ...updates,
    };

    return this.configuration;
  }
}

// ===================================
// PostgreSQL Storage Implementation
// ===================================

export class DBStorage implements IStorage {
  // ===================================
  // User Auth Methods
  // ===================================

  async getUserById(id: string): Promise<User | undefined> {
    const users = await db.select().from(schema.users).where(eq(schema.users.id, id)).limit(1);
    return users[0];
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const users = await db.select().from(schema.users).where(eq(schema.users.email, email.toLowerCase())).limit(1);
    return users[0];
  }

  async createUser(email: string, password: string): Promise<User> {
    const id = randomUUID();
    const passwordHash = await bcrypt.hash(password, 10);
    
    const result = await db.insert(schema.users).values({
      id,
      email: email.toLowerCase(),
      passwordHash,
    }).returning();
    
    return result[0];
  }

  // ===================================
  // Widget Methods
  // ===================================

  async createWidget(insertWidget: InsertWidget & { slug?: string; publicToken?: string }): Promise<Widget> {
    const id = randomUUID();
    const slug = insertWidget.slug || generateSlug(insertWidget.name);
    const publicToken = insertWidget.publicToken || generatePublicToken();
    
    const result = await db.insert(schema.widgets).values({
      id,
      slug,
      publicToken,
      ownerId: insertWidget.ownerId,
      name: insertWidget.name,
      allowedCnaes: insertWidget.allowedCnaes || [],
      requireWhatsapp: insertWidget.requireWhatsapp || false,
      requireEmail: insertWidget.requireEmail !== false,
    }).returning();
    
    return result[0];
  }

  async getWidgetById(id: string): Promise<Widget | undefined> {
    const widgets = await db.select().from(schema.widgets).where(eq(schema.widgets.id, id)).limit(1);
    return widgets[0];
  }

  async getWidgetBySlug(slug: string): Promise<Widget | undefined> {
    const widgets = await db.select().from(schema.widgets).where(eq(schema.widgets.slug, slug)).limit(1);
    return widgets[0];
  }

  async getWidgetByToken(publicToken: string): Promise<Widget | undefined> {
    const widgets = await db.select().from(schema.widgets).where(eq(schema.widgets.publicToken, publicToken)).limit(1);
    return widgets[0];
  }

  async getWidgetsByOwner(ownerId: string): Promise<Widget[]> {
    return db.select().from(schema.widgets).where(eq(schema.widgets.ownerId, ownerId));
  }

  async updateWidget(id: string, updates: Partial<InsertWidget>): Promise<Widget | undefined> {
    const result = await db.update(schema.widgets)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(schema.widgets.id, id))
      .returning();
    
    return result[0];
  }

  async deleteWidget(id: string): Promise<boolean> {
    const result = await db.delete(schema.widgets).where(eq(schema.widgets.id, id)).returning();
    return result.length > 0;
  }

  // ===================================
  // Submission Methods
  // ===================================

  async createSubmission(insertSubmission: InsertSubmission): Promise<Submission> {
    const id = randomUUID();
    
    const result = await db.insert(schema.submissions).values({
      id,
      widgetId: insertSubmission.widgetId,
      cnpj: insertSubmission.cnpj,
      email: insertSubmission.email,
      password: insertSubmission.password,
      companyName: insertSubmission.companyName,
      cnae: insertSubmission.cnae,
      whatsapp: insertSubmission.whatsapp || null,
      status: insertSubmission.status || "approved",
    }).returning();
    
    return result[0];
  }

  async getSubmissionsByWidget(widgetId: string): Promise<Submission[]> {
    return db.select().from(schema.submissions).where(eq(schema.submissions.widgetId, widgetId));
  }

  async getSubmissionsByOwner(ownerId: string): Promise<Submission[]> {
    // Join widgets and submissions to get all submissions from owner's widgets
    return db.select({
      id: schema.submissions.id,
      widgetId: schema.submissions.widgetId,
      cnpj: schema.submissions.cnpj,
      email: schema.submissions.email,
      password: schema.submissions.password,
      companyName: schema.submissions.companyName,
      cnae: schema.submissions.cnae,
      whatsapp: schema.submissions.whatsapp,
      status: schema.submissions.status,
      createdAt: schema.submissions.createdAt,
    })
    .from(schema.submissions)
    .innerJoin(schema.widgets, eq(schema.submissions.widgetId, schema.widgets.id))
    .where(eq(schema.widgets.ownerId, ownerId));
  }

  async getSubmissionByCnpj(widgetId: string, cnpj: string): Promise<Submission | undefined> {
    const submissions = await db.select()
      .from(schema.submissions)
      .where(
        and(
          eq(schema.submissions.widgetId, widgetId),
          eq(schema.submissions.cnpj, cnpj)
        )
      )
      .limit(1);
    
    return submissions[0];
  }

  // ===================================
  // Legacy Methods (For Compatibility)
  // ===================================

  async getB2BAccountByCnpj(cnpj: string): Promise<B2BAccount | undefined> {
    const accounts = await db.select().from(schema.b2bAccounts).where(eq(schema.b2bAccounts.cnpj, cnpj)).limit(1);
    return accounts[0];
  }

  async getConfiguration(): Promise<WidgetConfiguration | undefined> {
    const configs = await db.select().from(schema.widgetConfigurations).limit(1);
    return configs[0];
  }

  async updateConfiguration(updates: Partial<WidgetConfiguration>): Promise<WidgetConfiguration> {
    // Get existing config or create one
    let config = await this.getConfiguration();
    
    if (!config) {
      const id = randomUUID();
      const result = await db.insert(schema.widgetConfigurations).values({
        id,
        allowedCnaes: updates.allowedCnaes || [],
        whatsappEnabled: updates.whatsappEnabled || false,
        extraFieldsEnabled: updates.extraFieldsEnabled || false,
      }).returning();
      return result[0];
    }
    
    const result = await db.update(schema.widgetConfigurations)
      .set(updates)
      .where(eq(schema.widgetConfigurations.id, config.id))
      .returning();
    
    return result[0];
  }
}

// Use DBStorage for production, MemStorage for testing
export const storage: IStorage = process.env.DATABASE_URL ? new DBStorage() : new MemStorage();
