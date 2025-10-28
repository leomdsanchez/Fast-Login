import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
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

export const storage = new MemStorage();
