import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { generatePassword, isValidCNPJFormat, formatCNPJ } from "./utils";
import { fetchCNPJData, isCNAEAllowed } from "./cnpj-api";
import { isAuthenticated, verifyPassword, getUserFromSession } from "./auth";
import { 
  cnpjValidationRequestSchema, 
  type CNPJValidationResponse,
  insertWidgetSchema,
  registerSchema,
  loginSchema,
} from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // ===================================
  // Auth Routes
  // ===================================

  /**
   * POST /api/register
   * Register a new user
   */
  app.post('/api/register', async (req, res) => {
    try {
      const validationResult = registerSchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json({ 
          message: "Dados inválidos", 
          errors: validationResult.error.issues 
        });
      }

      const { email, password } = validationResult.data;

      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: "Email já cadastrado" });
      }

      // Create user
      const user = await storage.createUser(email, password);

      // Set session
      req.session.userId = user.id;

      // Return user without password
      const { passwordHash, ...userWithoutPassword } = user;
      res.status(201).json(userWithoutPassword);
    } catch (error) {
      console.error("Error registering user:", error);
      res.status(500).json({ message: "Erro ao criar conta" });
    }
  });

  /**
   * POST /api/login
   * Login with email and password
   */
  app.post('/api/login', async (req, res) => {
    try {
      const validationResult = loginSchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json({ 
          message: "Dados inválidos", 
          errors: validationResult.error.issues 
        });
      }

      const { email, password } = validationResult.data;

      // Find user
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ message: "Email ou senha incorretos" });
      }

      // Verify password
      const isValid = await verifyPassword(password, user.passwordHash);
      if (!isValid) {
        return res.status(401).json({ message: "Email ou senha incorretos" });
      }

      // Set session
      req.session.userId = user.id;

      // Return user without password
      const { passwordHash, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error logging in:", error);
      res.status(500).json({ message: "Erro ao fazer login" });
    }
  });

  /**
   * POST /api/logout
   * Logout the current user
   */
  app.post('/api/logout', (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Erro ao fazer logout" });
      }
      res.json({ message: "Logout realizado com sucesso" });
    });
  });

  /**
   * GET /api/auth/user
   * Returns the currently logged in user
   */
  app.get('/api/auth/user', isAuthenticated, async (req, res) => {
    try {
      const user = await getUserFromSession(req);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Return user without password
      const { passwordHash, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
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
  app.post("/api/widgets", isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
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
  app.get("/api/widgets", isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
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
  app.get("/api/widgets/:id", isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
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
  app.patch("/api/widgets/:id", isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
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
  app.delete("/api/widgets/:id", isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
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
  app.get("/api/widgets/:id/submissions", isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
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
  app.get("/api/submissions", isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const submissions = await storage.getSubmissionsByOwner(userId);
      return res.json(submissions);
    } catch (error) {
      console.error("Error fetching submissions:", error);
      return res.status(500).json({ message: "Failed to fetch submissions" });
    }
  });

  // ===================================
  // Public Widget Routes (No Auth Required)
  // ===================================

  /**
   * GET /api/widget/:slug
   * Returns widget configuration by slug (public access)
   */
  app.get("/api/widget/:slug", async (req, res) => {
    try {
      const { slug } = req.params;
      const widget = await storage.getWidgetBySlug(slug);
      
      if (!widget) {
        return res.status(404).json({ message: "Widget not found" });
      }

      // Return only public fields
      const publicWidget = {
        id: widget.id,
        name: widget.name,
        slug: widget.slug,
        publicToken: widget.publicToken,
        allowedCnaes: widget.allowedCnaes,
        requireWhatsapp: widget.requireWhatsapp || false,
        requireEmail: widget.requireEmail !== false,
      };

      return res.json(publicWidget);
    } catch (error) {
      console.error("Error fetching widget by slug:", error);
      return res.status(500).json({ message: "Failed to fetch widget" });
    }
  });

  /**
   * POST /api/widget/:slug/validate
   * Validates CNPJ and creates submission for a specific widget
   */
  app.post("/api/widget/:slug/validate", async (req, res) => {
    try {
      const { slug } = req.params;
      const { cnpj, email, whatsapp } = req.body;

      // Get widget by slug
      const widget = await storage.getWidgetBySlug(slug);
      
      if (!widget) {
        return res.status(404).json({
          approved: false,
          message: "Formulário não encontrado",
        });
      }

      // Validate CNPJ format
      if (!isValidCNPJFormat(cnpj)) {
        return res.status(400).json({
          approved: false,
          message: "CNPJ inválido. Verifique o formato.",
        });
      }

      // Check if CNPJ already registered for this widget
      const existingSubmission = await storage.getSubmissionByCnpj(widget.id, cnpj);
      if (existingSubmission) {
        return res.status(400).json({
          approved: false,
          message: "Este CNPJ já está cadastrado neste formulário.",
        });
      }

      // Fetch CNPJ data from APIs
      const cnpjData = await fetchCNPJData(cnpj);
      
      if (!cnpjData) {
        return res.status(500).json({
          approved: false,
          message: "Não foi possível validar o CNPJ. Tente novamente mais tarde.",
        });
      }

      // Check if widget has allowed CNAEs configured
      if (!widget.allowedCnaes || widget.allowedCnaes.length === 0) {
        return res.status(403).json({
          approved: false,
          message: "Formulário não configurado. Entre em contato com o proprietário.",
        });
      }

      // Check if CNAE is allowed
      const cnaeAllowed = isCNAEAllowed(cnpjData.cnae, widget.allowedCnaes);
      
      if (!cnaeAllowed) {
        return res.json({
          approved: false,
          message: `CNAE ${cnpjData.cnae} não autorizado para cadastro neste formulário.`,
          companyName: cnpjData.companyName,
          cnae: cnpjData.cnae,
        });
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

      // Return success
      return res.json({
        approved: true,
        message: "Cadastro aprovado com sucesso!",
        companyName: cnpjData.companyName,
        cnae: cnpjData.cnae,
        password: password,
      });
    } catch (error) {
      console.error("Error validating CNPJ:", error);
      return res.status(500).json({
        approved: false,
        message: "Erro ao processar validação. Tente novamente.",
      });
    }
  });

  // ===================================
  // CNPJ Validation Routes (Public)
  // ===================================

  /**
   * POST /api/check-cnpj
   * Step 1: Check if CNPJ can register (doesn't create account)
   * Returns company data if valid, or alreadyRegistered flag
   */
  app.post("/api/check-cnpj", async (req, res) => {
    try {
      const { publicToken, cnpj } = req.body;

      if (!publicToken || !cnpj) {
        return res.status(400).json({
          valid: false,
          message: "Dados inválidos. CNPJ e token são obrigatórios.",
        });
      }

      // Get widget by public token
      const widget = await storage.getWidgetByToken(publicToken);
      
      if (!widget) {
        return res.status(404).json({
          valid: false,
          message: "Widget não encontrado.",
        });
      }

      // Validate CNPJ format
      if (!isValidCNPJFormat(cnpj)) {
        return res.status(400).json({
          valid: false,
          message: "CNPJ inválido. Verifique o formato.",
        });
      }

      // Check if CNPJ already registered for this widget
      const existingSubmission = await storage.getSubmissionByCnpj(widget.id, cnpj);
      if (existingSubmission) {
        return res.status(200).json({
          valid: true,
          alreadyRegistered: true,
          message: "CNPJ já cadastrado. Redirecionando para loja...",
        });
      }

      // Fetch CNPJ data from APIs
      const cnpjData = await fetchCNPJData(cnpj);
      
      if (!cnpjData) {
        return res.status(500).json({
          valid: false,
          message: "Não foi possível validar o CNPJ. Tente novamente.",
        });
      }

      // Check if widget has allowed CNAEs
      if (!widget.allowedCnaes || widget.allowedCnaes.length === 0) {
        return res.status(403).json({
          valid: false,
          message: "Widget não configurado.",
        });
      }

      // Check if CNAE is allowed
      const cnaeAllowed = isCNAEAllowed(cnpjData.cnae, widget.allowedCnaes);
      
      if (!cnaeAllowed) {
        return res.status(403).json({
          valid: false,
          message: `CNAE ${cnpjData.cnae} não autorizado para cadastro.`,
          companyData: {
            cnpj: formatCNPJ(cnpjData.cnpj),
            companyName: cnpjData.companyName,
            cnae: cnpjData.cnae,
          },
        });
      }

      // Return company data without creating account yet
      return res.status(200).json({
        valid: true,
        alreadyRegistered: false,
        message: "Empresa habilitada para cadastro!",
        companyData: {
          cnpj: formatCNPJ(cnpjData.cnpj),
          companyName: cnpjData.companyName,
          cnae: cnpjData.cnae,
          email: cnpjData.email || undefined,
          phone: cnpjData.phone || undefined,
        },
      });
    } catch (error) {
      console.error("Error checking CNPJ:", error);
      return res.status(500).json({
        valid: false,
        message: "Erro interno. Tente novamente.",
      });
    }
  });

  /**
   * POST /api/validate-cnpj
   * Step 2: Create account with email (after CNPJ check)
   * Public endpoint - validates CNPJ based on widget configuration
   * Requires publicToken to identify which widget is being used
   */
  app.post("/api/validate-cnpj", async (req, res) => {
    try {
      const { publicToken, cnpj, email, whatsapp } = req.body;
      
      if (!publicToken || !cnpj || !email) {
        return res.status(400).json({
          valid: false,
          message: "Dados inválidos. CNPJ, email e token são obrigatórios.",
        } as CNPJValidationResponse);
      }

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

  const httpServer = createServer(app);

  return httpServer;
}
