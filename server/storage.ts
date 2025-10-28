import { randomUUID } from "crypto";
import type {
  User,
  InsertUser,
  B2BAccount,
  InsertB2BAccount,
  WidgetConfiguration,
  InsertWidgetConfiguration,
} from "@shared/schema";

export interface IStorage {
  // User methods (legacy)
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // B2B Account methods
  getB2BAccount(id: string): Promise<B2BAccount | undefined>;
  getB2BAccountByCnpj(cnpj: string): Promise<B2BAccount | undefined>;
  createB2BAccount(account: InsertB2BAccount): Promise<B2BAccount>;
  getAllB2BAccounts(): Promise<B2BAccount[]>;

  // Widget Configuration methods
  getConfiguration(): Promise<WidgetConfiguration | undefined>;
  updateConfiguration(updates: Partial<InsertWidgetConfiguration>): Promise<WidgetConfiguration>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private b2bAccounts: Map<string, B2BAccount>;
  private configuration: WidgetConfiguration | null;

  constructor() {
    this.users = new Map();
    this.b2bAccounts = new Map();
    
    // Initialize with default configuration
    this.configuration = {
      id: randomUUID(),
      allowedCnaes: [],
      whatsappEnabled: false,
      extraFieldsEnabled: false,
    };
  }

  // User methods (legacy)
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  // B2B Account methods
  async getB2BAccount(id: string): Promise<B2BAccount | undefined> {
    return this.b2bAccounts.get(id);
  }

  async getB2BAccountByCnpj(cnpj: string): Promise<B2BAccount | undefined> {
    return Array.from(this.b2bAccounts.values()).find(
      (account) => account.cnpj === cnpj,
    );
  }

  async createB2BAccount(insertAccount: InsertB2BAccount): Promise<B2BAccount> {
    const id = randomUUID();
    const account: B2BAccount = { ...insertAccount, id };
    this.b2bAccounts.set(id, account);
    return account;
  }

  async getAllB2BAccounts(): Promise<B2BAccount[]> {
    return Array.from(this.b2bAccounts.values());
  }

  // Widget Configuration methods
  async getConfiguration(): Promise<WidgetConfiguration | undefined> {
    return this.configuration || undefined;
  }

  async updateConfiguration(
    updates: Partial<InsertWidgetConfiguration>,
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
