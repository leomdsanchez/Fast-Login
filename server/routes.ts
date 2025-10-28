import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { generatePassword, isValidCNPJFormat, formatCNPJ } from "./utils";
import { fetchCNPJData, isCNAEAllowed } from "./cnpj-api";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { 
  cnpjValidationRequestSchema, 
  type CNPJValidationResponse,
  insertWidgetSchema,
} from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup Replit Auth
  await setupAuth(app);

  // ===================================
  // Auth Routes
  // ===================================

  /**
   * GET /api/auth/user
   * Returns the currently logged in user
   */
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // ===================================
  // Widget Routes (Protected)
  // ===================================

  /**
   * POST /api/widgets
   * Creates a new widget for the logged-in user
   */
  app.post("/api/widgets", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validationResult = insertWidgetSchema.safeParse({
        ...req.body,
        ownerId: userId,
      });
      
      if (!validationResult.success) {
        return res.status(400).json({ 
          message: "Invalid widget data", 
          errors: validationResult.error.issues 
        });
      }

      const widget = await storage.createWidget(validationResult.data);
      return res.status(201).json(widget);
    } catch (error) {
      console.error("Error creating widget:", error);
      return res.status(500).json({ message: "Failed to create widget" });
    }
  });

  /**
   * GET /api/widgets
   * Returns all widgets owned by the logged-in user
   */
  app.get("/api/widgets", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const widgets = await storage.getWidgetsByOwner(userId);
      return res.json(widgets);
    } catch (error) {
      console.error("Error fetching widgets:", error);
      return res.status(500).json({ message: "Failed to fetch widgets" });
    }
  });

  /**
   * GET /api/widgets/:id
   * Returns a specific widget (must be owned by user)
   */
  app.get("/api/widgets/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const widget = await storage.getWidgetById(req.params.id);
      
      if (!widget) {
        return res.status(404).json({ message: "Widget not found" });
      }
      
      if (widget.ownerId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      return res.json(widget);
    } catch (error) {
      console.error("Error fetching widget:", error);
      return res.status(500).json({ message: "Failed to fetch widget" });
    }
  });

  /**
   * PATCH /api/widgets/:id
   * Updates a widget (must be owned by user)
   */
  app.patch("/api/widgets/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const widget = await storage.getWidgetById(req.params.id);
      
      if (!widget) {
        return res.status(404).json({ message: "Widget not found" });
      }
      
      if (widget.ownerId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }

      const validFields = ["name", "allowedCnaes", "requireWhatsapp", "requireEmail"];
      const updates: any = {};
      
      for (const key of validFields) {
        if (key in req.body) {
          updates[key] = req.body[key];
        }
      }

      const updatedWidget = await storage.updateWidget(req.params.id, updates);
      return res.json(updatedWidget);
    } catch (error) {
      console.error("Error updating widget:", error);
      return res.status(500).json({ message: "Failed to update widget" });
    }
  });

  /**
   * DELETE /api/widgets/:id
   * Deletes a widget (must be owned by user)
   */
  app.delete("/api/widgets/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const widget = await storage.getWidgetById(req.params.id);
      
      if (!widget) {
        return res.status(404).json({ message: "Widget not found" });
      }
      
      if (widget.ownerId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }

      const deleted = await storage.deleteWidget(req.params.id);
      
      if (deleted) {
        return res.status(204).send();
      } else {
        return res.status(500).json({ message: "Failed to delete widget" });
      }
    } catch (error) {
      console.error("Error deleting widget:", error);
      return res.status(500).json({ message: "Failed to delete widget" });
    }
  });

  // ===================================
  // Submission Routes (Protected)
  // ===================================

  /**
   * GET /api/widgets/:id/submissions
   * Returns all submissions for a widget (must be owned by user)
   */
  app.get("/api/widgets/:id/submissions", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const widget = await storage.getWidgetById(req.params.id);
      
      if (!widget) {
        return res.status(404).json({ message: "Widget not found" });
      }
      
      if (widget.ownerId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }

      const submissions = await storage.getSubmissionsByWidget(req.params.id);
      return res.json(submissions);
    } catch (error) {
      console.error("Error fetching submissions:", error);
      return res.status(500).json({ message: "Failed to fetch submissions" });
    }
  });

  /**
   * GET /api/submissions
   * Returns all submissions for all widgets owned by the user
   */
  app.get("/api/submissions", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const submissions = await storage.getSubmissionsByOwner(userId);
      return res.json(submissions);
    } catch (error) {
      console.error("Error fetching submissions:", error);
      return res.status(500).json({ message: "Failed to fetch submissions" });
    }
  });

  // ===================================
  // Public Widget Validation Endpoint
  // ===================================

  /**
   * POST /api/validate-cnpj
   * Public endpoint - validates CNPJ based on widget configuration
   * Requires publicToken to identify which widget is being used
   */
  app.post("/api/validate-cnpj", async (req, res) => {
    try {
      // Validate request body
      const validationResult = cnpjValidationRequestSchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json({
          valid: false,
          message: "Dados inválidos. Verifique o CNPJ, e-mail e token do widget.",
        } as CNPJValidationResponse);
      }

      const { publicToken, cnpj, email, whatsapp } = validationResult.data;

      // Get widget by public token
      const widget = await storage.getWidgetByToken(publicToken);
      
      if (!widget) {
        return res.status(404).json({
          valid: false,
          message: "Widget não encontrado. Verifique o código de integração.",
        } as CNPJValidationResponse);
      }

      // Validate CNPJ format
      if (!isValidCNPJFormat(cnpj)) {
        return res.status(400).json({
          valid: false,
          message: "CNPJ inválido. Verifique o formato.",
        } as CNPJValidationResponse);
      }

      // Check if CNPJ already registered for this widget
      const existingSubmission = await storage.getSubmissionByCnpj(widget.id, cnpj);
      if (existingSubmission) {
        return res.status(400).json({
          valid: false,
          message: "Este CNPJ já está cadastrado.",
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

      // Check if widget has allowed CNAEs configured
      if (!widget.allowedCnaes || widget.allowedCnaes.length === 0) {
        return res.status(403).json({
          valid: false,
          message: "Widget não configurado. Entre em contato com o administrador.",
        } as CNPJValidationResponse);
      }

      // Check if CNAE is allowed for this widget
      const cnaeAllowed = isCNAEAllowed(cnpjData.cnae, widget.allowedCnaes);
      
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

      // Create submission
      const submission = await storage.createSubmission({
        widgetId: widget.id,
        cnpj: cnpj,
        email,
        password,
        companyName: cnpjData.companyName,
        cnae: cnpjData.cnae,
        whatsapp: whatsapp || null,
        status: "approved",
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
          email: submission.email,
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

  // ===================================
  // Legacy Routes (For Backward Compatibility)
  // ===================================

  /**
   * GET /api/config
   * Returns global widget configuration (legacy)
   */
  app.get("/api/config", async (req, res) => {
    try {
      const config = await storage.getConfiguration();
      
      if (!config) {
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
   * Updates global widget configuration (legacy)
   */
  app.patch("/api/config", async (req, res) => {
    try {
      const updates = req.body;
      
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

  const httpServer = createServer(app);

  return httpServer;
}
