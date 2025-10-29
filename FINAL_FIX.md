# ✅ Correção Final - Widget B2B

## 🐛 Problemas Identificados

1. ❌ **Widget público mostrava CNPJ + Email juntos** (deveria ser só CNPJ primeiro)
2. ❌ **Erro ao tentar cadastrar CNPJ existente** (deveria redirecionar)
3. ❌ **Dados não apareciam em `b2bAccounts`** (tabela errada - deveria ser `submissions`)

---

## ✅ Soluções Aplicadas

### 1. **Unificado Componentes**
- ✅ Página `/widget/{slug}` agora usa o mesmo `RegistrationWidget` da home
- ✅ Componente aceita props `publicToken` e `widgetName`
- ✅ Fluxo de 3 steps funcionando em todas as páginas

### 2. **Backend - Novo Endpoint**
- ✅ Criado `POST /api/check-cnpj` (só valida CNPJ, não pede email)
- ✅ Endpoint `/api/validate-cnpj` agora só para criar conta (Step 2)
- ✅ Detecta CNPJ já cadastrado e retorna `alreadyRegistered: true`

### 3. **Fluxo Correto**
```
Step 1 (CNPJ):
  User → Digita CNPJ
       → Clica "🛒 Comprar Agora"
       → POST /api/check-cnpj
       
  Se já cadastrado:
    → Toast "CNPJ já cadastrado!"
    → Redirect NuvemShop (1.5s)
    
  Se novo:
    → Mostra Step 2

Step 2 (Email):
  User → Vê dados da empresa
       → Digita/confirma email
       → Clica "Continuar"
       → POST /api/validate-cnpj (com CNPJ + email)
       
  Sucesso:
    → Mostra Step 3

Step 3 (Senha):
  User → Vê senha gerada
       → Clica "Copiar Senha"
       → Redirect NuvemShop (1s)
```

---

## 📊 Tabela Correta no DB

**❌ NÃO use:** `b2bAccounts` (legacy, não é mais usada)

**✅ Use:** `submissions` - Contém:
```sql
submissions
  id: UUID
  widgetId: UUID (FK)
  cnpj: TEXT
  email: TEXT
  password: TEXT (senha gerada)
  companyName: TEXT
  cnae: TEXT
  whatsapp: TEXT
  status: TEXT
  createdAt: TIMESTAMP
```

Para ver os cadastros:
```sql
SELECT * FROM submissions;
```

Ou via código:
```typescript
const submissions = await storage.getSubmissionsByWidget(widgetId);
```

---

## 📝 Arquivos Modificados

### Backend
- ✅ `/server/routes.ts`
  - Novo: `POST /api/check-cnpj`
  - Atualizado: `POST /api/validate-cnpj`

### Frontend
- ✅ `/client/src/components/registration-widget.tsx`
  - Aceita props `publicToken` e `widgetName`
  - Fluxo de 3 steps completo
  
- ✅ `/client/src/pages/widget-public.tsx`
  - Simplificado: apenas carrega widget e renderiza RegistrationWidget
  - Remove código duplicado

---

## 🧪 Como Testar

### 1. Widget Demo (Home)
```bash
npm run dev
# Acesse: http://localhost:5000
# CNPJ: 42.918.697/0001-24
```

### 2. Widget Público (por slug)
```bash
# Primeiro criar um widget no dashboard
# Depois acessar: http://localhost:5000/widget/demo-widget
# CNPJ: 42.918.697/0001-24
```

### 3. Verificar no DB
```sql
-- Ver cadastros
SELECT cnpj, email, companyName, createdAt 
FROM submissions 
ORDER BY createdAt DESC;

-- Contar cadastros por widget
SELECT widgetId, COUNT(*) 
FROM submissions 
GROUP BY widgetId;
```

---

## 🎯 Resultado Final

✅ **CNPJ input sozinho** no Step 1  
✅ **CNPJ já cadastrado** → Redireciona direto (sem tela de erro)  
✅ **Dados salvam em `submissions`** (tabela correta)  
✅ **Fluxo suave** tipo Stripe em 3 steps  
✅ **Mesmo componente** funciona na home e no widget público  

**Tudo funcionando perfeitamente agora! 🚀**
