# B2B CNPJ Validation Widget

## Overview

This is a **multi-tenant B2B registration widget system** that validates Brazilian company tax IDs (CNPJs) and restricts access based on business classification codes (CNAEs). The system provides embeddable registration forms that fetch company data from public APIs, validate business types against configurable allow-lists, and automatically generate secure access credentials for approved businesses.

**Multi-Tenant Architecture (Updated Oct 2025)**: Each authenticated proprietário (business owner) can create and manage multiple customized registration widgets. Each widget has its own CNAE configuration, public token for embedding, and isolated submission tracking. The system supports traditional email/password authentication with bcrypt hashing and PostgreSQL session persistence.

The application serves three primary interfaces:
1. **Public Widget**: Embeddable registration form accessed via unique publicToken
2. **Landing Page**: Marketing page for unauthenticated visitors
3. **Authenticated Dashboard**: Widget management and submissions tracking for logged-in proprietários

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

1. **users table** (Multi-tenant proprietários):
   - Stores authenticated business owners
   - Fields: id (UUID PK), email (unique), passwordHash, createdAt, updatedAt
   - Uses bcrypt for password hashing (salt rounds: 10)

2. **sessions table** (PostgreSQL session storage):
   - Stores Express session data for persistence
   - Managed by connect-pg-simple session store
   - Fields: sid (PK), sess (JSON), expire

3. **widgets table** (Multi-tenant widget configurations):
   - Each proprietário can own multiple widgets
   - Fields: id (serial PK), ownerId (FK to users), name, publicToken (unique), allowedCnaes (text array), whatsappEnabled, extraFieldsEnabled, createdAt, updatedAt
   - publicToken is a cryptographically secure UUID for public embedding

4. **submissions table** (Isolated submissions per widget):
   - Stores CNPJ validation submissions
   - Fields: id (serial PK), widgetId (FK to widgets), cnpj, email, password, companyName, whatsapp, createdAt
   - Tenant-scoped: submissions linked to specific widgets

**Storage Abstraction**: IStorage interface with two implementations:
- **DBStorage**: PostgreSQL persistence using Drizzle ORM (used when DATABASE_URL is set)
- **MemStorage**: In-memory fallback for testing (used when DATABASE_URL is not available)
Both implementations support multi-tenant methods (getWidgetsByOwner, getSubmissionsByWidget, etc.).

**Migration Strategy**: Drizzle Kit handles schema migrations with `npm run db:push --force` command.

**Key Design Decisions**:
- Schema shared between client and server via `@shared` path alias
- Zod schemas generated from Drizzle schemas using drizzle-zod for type safety
- publicToken provides secure, read-only access to widget configuration for public forms
- Foreign key constraints ensure data integrity and cascading deletes
- Tenant isolation enforced at storage layer with ownerId filtering

### Authentication and Authorization

**Proprietário Authentication**: Traditional email/password authentication system:
- **Registration**: POST `/api/register` - Creates user with bcrypt password hash (10 rounds)
- **Login**: POST `/api/login` - Validates credentials and creates session
- **Logout**: POST `/api/logout` - Destroys session
- **Current User**: GET `/api/auth/user` - Returns authenticated user info

**Implementation Details**:
- Password hashing: bcrypt with 10 salt rounds
- Sessions: PostgreSQL persistence via connect-pg-simple (7-day TTL)
- Session store: Automatically creates `sessions` table if missing
- `isAuthenticated` middleware protects dashboard and widget management routes
- Session cookies: httpOnly, secure in production, 7-day maxAge

**B2B Registration Password Generation**: For validated CNPJ submissions, passwords are auto-generated server-side using 12-character alphanumeric format (XXXX-XXXX-XXXX), excluding visually similar characters (I, l, 1, O, 0).

**Authorization Model**:
- Public widgets accessible via publicToken (read-only widget configuration)
- Authenticated routes require valid session (managed by Express session)
- Tenant isolation: proprietários can only access their own widgets and submissions
- Widget CRUD operations filtered by `ownerId` at storage layer

**Key Design Decisions**:
- Simple email/password auth keeps dependencies minimal (KISS principle)
- PostgreSQL session store ensures sessions persist across server restarts
- publicToken enables secure embedding without exposing proprietário credentials
- Tenant scoping enforced at API layer prevents cross-tenant data leaks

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