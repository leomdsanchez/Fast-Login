# B2B CNPJ Validation Widget

## Overview

This is a B2B registration widget system that validates Brazilian company tax IDs (CNPJs) and restricts access based on business classification codes (CNAEs). The system provides an embeddable registration form that fetches company data from public APIs, validates business types against configurable allow-lists, and automatically generates secure access credentials for approved businesses.

The application serves two primary interfaces: a public-facing registration widget for B2B customers and an administrative dashboard for configuring validation rules and managing allowed business types.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React with TypeScript, using Vite as the build tool and development server.

**UI Component System**: Utilizes shadcn/ui components built on top of Radix UI primitives. The design system follows a "New York" style variant with Stripe-inspired design principles emphasizing trust, clarity, and smooth micro-interactions.

**Styling**: TailwindCSS with custom CSS variables for theming. The system supports both light and dark modes through CSS custom properties defined at the root level.

**State Management**: 
- React Query (@tanstack/react-query) for server state management with infinite stale time and disabled refetching by default
- React Hook Form for form state management with Zod schema validation
- Context API for toast notifications

**Routing**: Wouter for client-side routing (lightweight alternative to React Router)

**Key Design Decisions**:
- Component library is pre-configured with path aliases (@/, @shared/, @assets/) for clean imports
- Forms use controlled components with schema validation at the boundary
- Animations powered by Framer Motion for state transitions in the registration widget

### Backend Architecture

**Runtime**: Node.js with Express framework

**Language**: TypeScript with ES modules (type: "module" in package.json)

**API Structure**: RESTful endpoints organized in `/api/*` routes:
- `POST /api/validate-cnpj` - Main validation endpoint for CNPJ registration
- `GET/PATCH /api/config` - Widget configuration management

**Request Handling**:
- JSON body parsing with raw body capture for verification
- Request/response logging middleware for API routes
- Credential-based session management

**Key Design Decisions**:
- Separates route registration from server initialization for modularity
- Uses Vite middleware in development for HMR and SSR capabilities
- Raw request bodies captured for potential webhook signature verification
- API responses include comprehensive logging (truncated at 80 characters)

### Data Storage

**ORM**: Drizzle ORM with PostgreSQL dialect

**Database Driver**: @neondatabase/serverless (optimized for Neon PostgreSQL)

**Schema Design** (defined in `shared/schema.ts`):

1. **b2b_accounts table**:
   - Stores validated company registrations
   - Fields: id (UUID), cnpj (unique), email, password, companyName, whatsapp
   - CNPJ serves as natural unique identifier

2. **widget_configurations table**:
   - Single-row configuration store
   - Fields: id (UUID), allowedCnaes (text array), whatsappEnabled (boolean), extraFieldsEnabled (boolean)
   - Array-based CNAE storage for flexible business type filtering

**Storage Abstraction**: IStorage interface with MemStorage in-memory implementation for development/testing. Production uses Drizzle ORM with PostgreSQL.

**Migration Strategy**: Drizzle Kit handles schema migrations with output to `/migrations` directory.

**Key Design Decisions**:
- Schema shared between client and server via `@shared` path alias
- Zod schemas generated from Drizzle schemas using drizzle-zod for type safety
- In-memory storage fallback allows development without database
- Configuration designed as single-row table (singleton pattern)

### Authentication and Authorization

**Authentication**: Password-based authentication with auto-generated secure credentials.

**Password Generation**: Custom implementation generating 12-character alphanumeric passwords in format XXXX-XXXX-XXXX, excluding visually similar characters (I, l, 1, O, 0).

**Session Management**: Express session middleware with PostgreSQL session store (connect-pg-simple).

**Key Design Decisions**:
- Passwords auto-generated server-side and displayed once to user
- No traditional login flow implemented yet (mock login page exists)
- Sessions stored in database for persistence across restarts
- Credentials include option for include cookies for CORS scenarios

### External Dependencies

**CNPJ Validation APIs** (with fallback strategy):

1. **Primary**: BrasilAPI (`https://brasilapi.com.br/api/cnpj/v1/{cnpj}`)
   - Returns: razao_social, nome_fantasia, cnae_fiscal, situacao_cadastral
   - 10-second timeout

2. **Fallback**: Minha Receita (`https://minhareceita.org/{cnpj}`)
   - Same data structure as primary
   - Used when BrasilAPI fails or times out

**API Client**: Axios for HTTP requests with configurable timeouts.

**Key Integration Decisions**:
- Dual-API strategy ensures high availability for CNPJ validation
- CNAE codes validated against configurable allow-list from database
- Company name extracted from either razao_social or nome_fantasia fields
- API failures gracefully handled with user-friendly error messages

**Third-Party UI Libraries**:
- Radix UI primitives for accessible components
- Lucide React for icons
- Framer Motion for animations
- React Day Picker for calendar components
- Recharts for potential dashboard visualizations

**Development Tools**:
- ESBuild for production server bundling
- TypeScript compiler for type checking (noEmit mode)
- Replit-specific plugins for dev banner, error overlay, and cartographer integration