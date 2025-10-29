# 🔧 Correção do Fluxo do Widget - Experiência Tipo Stripe

## 🎯 Problemas Corrigidos

### 1. **CNPJ já cadastrado** ❌ Antes
- Mostrava tela de erro "CNPJ já está cadastrado"
- Usuário precisava clicar para ir para loja

### ✅ Agora
- Detecta automaticamente
- Toast de sucesso: "CNPJ já cadastrado! 🎉"
- **Redireciona direto para NuvemShop após 1.5s**

### 2. **Email obrigatório no Step 1** ❌ Antes
- Pedia CNPJ + email logo no primeiro form
- Fricção desnecessária

### ✅ Agora
- **Step 1**: Apenas CNPJ
- **Step 2**: Pede email (se aprovado)
- **Step 3**: Mostra senha

---

## 🔄 Novo Fluxo Backend

### Endpoint 1: `POST /api/check-cnpj`
**Propósito:** Validar CNPJ sem criar conta

**Request:**
```json
{
  "publicToken": "demo-widget",
  "cnpj": "42918697000124"
}
```

**Response (CNPJ novo):**
```json
{
  "valid": true,
  "alreadyRegistered": false,
  "message": "Empresa habilitada para cadastro!",
  "companyData": {
    "cnpj": "42.918.697/0001-24",
    "companyName": "EMPRESA LTDA",
    "cnae": "5611201"
  }
}
```

**Response (CNPJ já existe):**
```json
{
  "valid": true,
  "alreadyRegistered": true,
  "message": "CNPJ já cadastrado. Redirecionando para loja..."
}
```

**Response (CNAE não permitido):**
```json
{
  "valid": false,
  "message": "CNAE 1234567 não autorizado para cadastro.",
  "companyData": {
    "cnpj": "42.918.697/0001-24",
    "companyName": "EMPRESA LTDA",
    "cnae": "1234567"
  }
}
```

### Endpoint 2: `POST /api/validate-cnpj`
**Propósito:** Criar conta com email (após Step 1)

**Request:**
```json
{
  "publicToken": "demo-widget",
  "cnpj": "42918697000124",
  "email": "empresa@example.com"
}
```

**Response:**
```json
{
  "valid": true,
  "message": "Cadastro aprovado com sucesso!",
  "companyData": {
    "cnpj": "42.918.697/0001-24",
    "companyName": "EMPRESA LTDA",
    "cnae": "5611201"
  },
  "account": {
    "email": "empresa@example.com",
    "password": "ABCD-EFGH-IJKL"
  }
}
```

---

## 🎨 Novo Fluxo Frontend

### Step 1: CNPJ Input
```typescript
// User digita CNPJ e clica "Comprar Agora"
handleCnpjSubmit()
  → checkCnpjMutation.mutate(cnpj)
    → POST /api/check-cnpj

// Response handling:
if (response.alreadyRegistered) {
  // 🎉 Toast + redirect automático
  toast("CNPJ já cadastrado!")
  setTimeout(() => {
    window.location.href = "https://nuvemshop.com.br/login"
  }, 1500)
}

if (response.valid && response.companyData) {
  // ✨ Mostra dados da empresa
  setCompanyName(response.companyData.companyName)
  setCnae(response.companyData.cnae)
  setStep("email") // → Step 2
}

if (!response.valid) {
  // ❌ CNAE não permitido
  setStep("error")
}
```

### Step 2: Email Confirmation
```typescript
// User confirma/edita email e clica "Continuar"
handleEmailSubmit()
  → createAccountMutation.mutate(email)
    → POST /api/validate-cnpj (com CNPJ + email)

// Response:
if (response.valid && response.account) {
  setGeneratedPassword(response.account.password)
  setStep("success") // → Step 3
}
```

### Step 3: Password Generated
```typescript
// User clica "Copiar Senha e Ir para Loja"
handleCopyPassword()
  → navigator.clipboard.writeText(password)
  → toast("Senha copiada!")
  → setTimeout(() => {
      window.location.href = "https://nuvemshop.com.br/login"
    }, 1000)
```

---

## 📝 Arquivos Modificados

### Backend
- ✅ `/server/routes.ts`
  - Novo endpoint: `POST /api/check-cnpj`
  - Atualizado: `POST /api/validate-cnpj` (agora requer email)

### Frontend
- ✅ `/client/src/components/registration-widget.tsx`
  - Separado em 2 mutations: `checkCnpjMutation` + `createAccountMutation`
  - Removido estado "already-registered" (redireciona direto)
  - Step 1 não pede email

---

## ✨ Experiência Final

### Fluxo Normal (CNPJ Novo)
1. 📝 Digita CNPJ → "Comprar Agora"
2. ⏳ Validando...
3. ✨ "Empresa Habilitada! 🎉" → Mostra nome + CNAE
4. ✉️ Confirma email → "Continuar"
5. 🔐 Senha gerada → "Copiar Senha"
6. 🚀 1s depois → Redirect NuvemShop

### Fluxo Express (CNPJ Já Existe)
1. 📝 Digita CNPJ → "Comprar Agora"
2. ⏳ Validando...
3. 🎉 Toast: "CNPJ já cadastrado!"
4. 🚀 1.5s depois → Redirect NuvemShop direto

### Fluxo de Erro (CNAE Não Permitido)
1. 📝 Digita CNPJ → "Comprar Agora"
2. ⏳ Validando...
3. ❌ "CNAE 1234567 não autorizado"
4. 🔄 "Tentar Novamente"

---

## 🧪 Como Testar

```bash
npm run dev
```

**CNPJ para testar:** `42.918.697/0001-24`

### Teste 1: Primeiro Cadastro
1. Digite o CNPJ
2. Veja step de email aparecer
3. Digite email
4. Receba a senha
5. Copie e seja redirecionado

### Teste 2: CNPJ Já Cadastrado
1. Use o mesmo CNPJ novamente
2. Veja o toast aparecer
3. Seja redirecionado automaticamente (sem tela de erro!)

---

## 🎉 Resultado

**Fluxo suave, rápido, sem fricção.**  
**Tipo Stripe. Tipo magia. ✨**
