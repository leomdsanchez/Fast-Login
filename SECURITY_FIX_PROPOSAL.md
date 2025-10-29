# 🚨 CRÍTICO: Senhas em Plain Text no DB

## ⚠️ PROBLEMA DE SEGURANÇA IDENTIFICADO

### Situação Atual (ERRADO) 🔴

```typescript
// shared/schema.ts - linha 90
export const submissions = pgTable("submissions", {
  id: varchar("id").primaryKey(),
  widgetId: varchar("widget_id").notNull(),
  cnpj: text("cnpj").notNull(),
  email: text("email").notNull(),
  password: text("password").notNull(), // ❌ PLAIN TEXT PASSWORD!
  companyName: text("company_name").notNull(),
  cnae: text("cnae").notNull(),
  status: text("status").notNull(),
  createdAt: timestamp("created_at"),
});
```

**Problemas:**
1. ❌ **Senha em plain text** no banco de dados
2. ❌ **Violação de LGPD/GDPR** - dados sensíveis sem proteção
3. ❌ **Risco de vazamento** - se DB é comprometido, todas as senhas expostas
4. ❌ **Má arquitetura** - `submissions` é para analytics, não autenticação

---

## ✅ PROPOSTA: Separação de Concerns

### Arquitetura Correta

```
┌─────────────────────────────────────┐
│  b2b_accounts (Autenticação)        │
│  --------------------------------   │
│  - CNPJ (unique)                    │
│  - email                            │
│  - passwordHash (bcrypt) ✅         │
│  - companyName                      │
│  - status (active/suspended)        │
│  - createdAt                        │
└─────────────────────────────────────┘
               │
               │ FK: accountId
               ▼
┌─────────────────────────────────────┐
│  submissions (Analytics/Tracking)   │
│  --------------------------------   │
│  - widgetId (qual widget usou)      │
│  - accountId (FK → b2b_accounts) ✅ │
│  - cnpj (denormalized for reports)  │
│  - cnae                             │
│  - status (approved/rejected)       │
│  - metadata (JSON - dados extras)   │
│  - createdAt                        │
│  - NO PASSWORD ✅                   │
└─────────────────────────────────────┘
```

---

## 📊 Schema Proposto

### 1. **b2b_accounts** (Contas B2B - Autenticação)

```typescript
export const b2bAccounts = pgTable("b2b_accounts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  cnpj: text("cnpj").notNull().unique(),
  email: text("email").notNull(),
  passwordHash: text("password_hash").notNull(), // ✅ bcrypt hash
  companyName: text("company_name").notNull(),
  cnae: text("cnae").notNull(),
  whatsapp: text("whatsapp"),
  status: text("status").notNull().default("active"), // active, suspended, inactive
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type B2BAccount = typeof b2bAccounts.$inferSelect;
```

**Propósito:**
- ✅ Autenticação das empresas B2B
- ✅ Senha hash com bcrypt (como `users`)
- ✅ 1 CNPJ = 1 conta
- ✅ Login via CNPJ ou email

### 2. **submissions** (Analytics/Tracking)

```typescript
export const submissions = pgTable("submissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  widgetId: varchar("widget_id").notNull().references(() => widgets.id, { onDelete: "cascade" }),
  accountId: varchar("account_id").references(() => b2bAccounts.id, { onDelete: "set null" }), // ✅ FK opcional
  cnpj: text("cnpj").notNull(), // Denormalizado para relatórios
  email: text("email").notNull(),
  companyName: text("company_name").notNull(),
  cnae: text("cnae").notNull(),
  whatsapp: text("whatsapp"),
  status: text("status").notNull().default("approved"), // approved, pending, rejected
  metadata: jsonb("metadata"), // Dados extras do formulário
  createdAt: timestamp("created_at").defaultNow(),
  // ❌ NO PASSWORD FIELD!
});

export type Submission = typeof submissions.$inferSelect;
```

**Propósito:**
- ✅ Log de todas as tentativas de cadastro
- ✅ Analytics (quantos cadastros por widget, CNAE, período)
- ✅ Auditoria (quem tentou cadastrar quando)
- ✅ **SEM senha** - apenas tracking
- ✅ FK para `b2bAccounts` se aprovado

---

## 🔄 Fluxo Atualizado

### Fluxo de Cadastro

```
1. User preenche widget
   ↓
2. POST /api/check-cnpj
   → Valida CNPJ
   → Verifica se já existe em b2b_accounts
   ↓
3. Se novo: POST /api/validate-cnpj
   → Gera senha temporária
   → Hash com bcrypt
   → INSERT em b2b_accounts (com passwordHash) ✅
   → INSERT em submissions (sem senha) ✅
   → Retorna senha plain text APENAS na response (não salva)
   ↓
4. User recebe senha e faz login
   → POST /api/b2b/login (CNPJ + senha)
   → Valida com bcrypt.compare()
   → Cria session
```

### Autenticação B2B

```typescript
// Nova rota para login B2B
POST /api/b2b/login
Body: {
  cnpj: "42.918.697/0001-24",
  password: "ABCD-EFGH-IJKL"
}

→ Busca em b2b_accounts por CNPJ
→ bcrypt.compare(password, passwordHash)
→ Se válido: cria session
→ Retorna account data
```

---

## 📝 Migração dos Dados

### Step 1: Criar nova tabela b2b_accounts (correta)

```sql
-- Já existe no schema, só precisa ativar
-- Adicionar passwordHash field
ALTER TABLE b2b_accounts 
  ADD COLUMN password_hash TEXT;

-- Remover password plain text (após migration)
ALTER TABLE b2b_accounts 
  DROP COLUMN password;
```

### Step 2: Migrar dados de submissions

```sql
-- Para cada submission aprovada, criar conta em b2b_accounts
INSERT INTO b2b_accounts (
  cnpj, email, password_hash, company_name, cnae, whatsapp, status
)
SELECT DISTINCT ON (cnpj)
  cnpj,
  email,
  -- ⚠️ Senhas plain text precisam ser re-hasheadas
  -- Melhor: invalidar e pedir reset de senha
  crypt(password, gen_salt('bf')), -- Hash com bcrypt
  company_name,
  cnae,
  whatsapp,
  'active'
FROM submissions
WHERE status = 'approved'
ON CONFLICT (cnpj) DO NOTHING;

-- Atualizar submissions com accountId
UPDATE submissions s
SET account_id = ba.id
FROM b2b_accounts ba
WHERE s.cnpj = ba.cnpj;

-- Remover password de submissions
ALTER TABLE submissions DROP COLUMN password;
```

---

## 🎯 Nova Estrutura de Tabelas

```
users (Proprietários - donos dos widgets)
  ↓ ownerId
widgets (Formulários de validação)
  ↓ widgetId
submissions (Log/Analytics) ← accountId → b2b_accounts (Empresas B2B)
```

**Separação clara:**
- `users` = Donos dos widgets (admin)
- `b2b_accounts` = Empresas cadastradas (clientes B2B)
- `widgets` = Configuração dos formulários
- `submissions` = Analytics e tracking (sem senha)

---

## ✅ Benefícios

### Segurança
- ✅ **Senhas hasheadas** (bcrypt) em `b2b_accounts`
- ✅ **Zero senhas plain text** no banco
- ✅ **LGPD compliant** - dados sensíveis protegidos
- ✅ **Auditável** - submissions tem log de tudo

### Arquitetura
- ✅ **Separation of concerns:**
  - `b2b_accounts` = autenticação
  - `submissions` = analytics
- ✅ **Escalável:** Fácil adicionar features B2B
- ✅ **Manutenível:** Cada tabela tem propósito claro

### Funcionalidades Futuras
- ✅ Reset de senha B2B
- ✅ Login B2B (CNPJ + senha)
- ✅ Dashboard B2B (empresas veem seu status)
- ✅ Multi-login (mesma empresa, múltiplos usuários)
- ✅ Analytics avançado (submissions sem expor senhas)

---

## 🚀 Implementação Recomendada

### Fase 1: Criar tabela b2b_accounts correta ✅
1. Atualizar schema com `passwordHash`
2. Remover campo `password` plain text
3. Adicionar `status`, `updatedAt`

### Fase 2: Atualizar endpoints ✅
1. Modificar `POST /api/validate-cnpj`:
   - Hash senha com bcrypt
   - INSERT em `b2b_accounts` (com hash)
   - INSERT em `submissions` (sem senha)
   
2. Criar `POST /api/b2b/login`:
   - Autentica empresas B2B
   - Valida com bcrypt

### Fase 3: Migrar dados existentes ⚠️
1. Hash senhas existentes (ou invalidar)
2. Mover para `b2b_accounts`
3. Remover `password` de `submissions`

### Fase 4: Remover widgetConfigurations (não usado) ✅

---

## 📊 Comparação

### Antes (ERRADO) ❌
```
submissions
├── password (plain text) ❌
└── Mistura autenticação + analytics ❌
```

### Depois (CORRETO) ✅
```
b2b_accounts
├── passwordHash (bcrypt) ✅
└── Só autenticação ✅

submissions
├── NO password ✅
└── Só analytics ✅
```

---

## 💡 Conclusão

**Sua observação está 100% correta!** 🎯

**Problemas atuais:**
1. ❌ Senhas em plain text (risco de segurança)
2. ❌ Tabela `b2b_accounts` não usada
3. ❌ `submissions` mistura autenticação + analytics

**Solução proposta:**
1. ✅ `b2b_accounts` com `passwordHash` (bcrypt)
2. ✅ `submissions` sem senha (apenas tracking)
3. ✅ Separação clara de responsabilidades
4. ✅ LGPD compliant

**Quer que eu implemente esta arquitetura correta agora?**

Isso envolve:
- Atualizar schema (b2b_accounts + submissions)
- Modificar endpoints de cadastro
- Criar endpoint de login B2B
- Migrar dados existentes
