import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { generatePassword, isValidCNPJFormat, formatCNPJ } from "./utils";
import { fetchCNPJData, isCNAEAllowed } from "./cnpj-api";
import { 
  cnpjValidationRequestSchema, 
  type CNPJValidationResponse,
  insertWidgetConfigurationSchema,
} from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  /**
   * POST /api/validate-cnpj
   * Validates CNPJ, checks CNAE, creates account if approved
   */
  app.post("/api/validate-cnpj", async (req, res) => {
    try {
      // Validate request body
      const validationResult = cnpjValidationRequestSchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json({
          valid: false,
          message: "Dados inválidos. Verifique o CNPJ e e-mail.",
        } as CNPJValidationResponse);
      }

      const { cnpj, email, whatsapp } = validationResult.data;

      // Validate CNPJ format
      if (!isValidCNPJFormat(cnpj)) {
        return res.status(400).json({
          valid: false,
          message: "CNPJ inválido. Verifique o formato.",
        } as CNPJValidationResponse);
      }

      // Check if CNPJ already registered
      const existingAccount = await storage.getB2BAccountByCnpj(cnpj);
      if (existingAccount) {
        return res.status(400).json({
          valid: false,
          message: "Este CNPJ já está cadastrado em nosso sistema.",
        } as CNPJValidationResponse);
      }

      // Fetch CNPJ data from APIs (with fallback)
      const cnpjData = await fetchCNPJData(cnpj);
      
      if (!cnpjData) {
        return res.status(500).json({
          valid: false,
          message: "Não foi possível validar o CNPJ. Tente novamente mais tarde.",
        } as CNPJValidationResponse);
      }

      // Get configuration to check allowed CNAEs
      const config = await storage.getConfiguration();
      
      if (!config || config.allowedCnaes.length === 0) {
        return res.status(403).json({
          valid: false,
          message: "Sistema não configurado. Entre em contato com o administrador.",
        } as CNPJValidationResponse);
      }

      // Check if CNAE is allowed
      const cnaeAllowed = isCNAEAllowed(cnpjData.cnae, config.allowedCnaes);
      
      if (!cnaeAllowed) {
        return res.status(403).json({
          valid: false,
          message: `CNAE ${cnpjData.cnae} não autorizado para cadastro. Entre em contato conosco para mais informações.`,
          companyData: {
            cnpj: formatCNPJ(cnpjData.cnpj),
            companyName: cnpjData.companyName,
            cnae: cnpjData.cnae,
          },
        } as CNPJValidationResponse);
      }

      // Generate password
      const password = generatePassword();

      // Create B2B account
      const account = await storage.createB2BAccount({
        cnpj: cnpj,
        email,
        password,
        companyName: cnpjData.companyName,
        whatsapp: whatsapp || null,
      });

      // Return success with account data
      return res.status(200).json({
        valid: true,
        message: "Cadastro aprovado com sucesso!",
        companyData: {
          cnpj: formatCNPJ(cnpjData.cnpj),
          companyName: cnpjData.companyName,
          cnae: cnpjData.cnae,
        },
        account: {
          email: account.email,
          password: password,
        },
      } as CNPJValidationResponse);
    } catch (error) {
      console.error("Error validating CNPJ:", error);
      return res.status(500).json({
        valid: false,
        message: "Erro interno do servidor. Tente novamente.",
      } as CNPJValidationResponse);
    }
  });

  /**
   * GET /api/config
   * Returns widget configuration
   */
  app.get("/api/config", async (req, res) => {
    try {
      const config = await storage.getConfiguration();
      
      if (!config) {
        // Return default config if none exists
        return res.json({
          id: "default",
          allowedCnaes: [],
          whatsappEnabled: false,
          extraFieldsEnabled: false,
        });
      }

      return res.json(config);
    } catch (error) {
      console.error("Error fetching config:", error);
      return res.status(500).json({ error: "Failed to fetch configuration" });
    }
  });

  /**
   * PATCH /api/config
   * Updates widget configuration
   */
  app.patch("/api/config", async (req, res) => {
    try {
      const updates = req.body;
      
      // Validate partial updates
      const validFields = ["allowedCnaes", "whatsappEnabled", "extraFieldsEnabled"];
      const filteredUpdates: any = {};
      
      for (const key of validFields) {
        if (key in updates) {
          filteredUpdates[key] = updates[key];
        }
      }

      const updatedConfig = await storage.updateConfiguration(filteredUpdates);
      return res.json(updatedConfig);
    } catch (error) {
      console.error("Error updating config:", error);
      return res.status(500).json({ error: "Failed to update configuration" });
    }
  });

  /**
   * GET /api/accounts
   * Returns all B2B accounts (for admin purposes)
   */
  app.get("/api/accounts", async (req, res) => {
    try {
      const accounts = await storage.getAllB2BAccounts();
      return res.json(accounts);
    } catch (error) {
      console.error("Error fetching accounts:", error);
      return res.status(500).json({ error: "Failed to fetch accounts" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
