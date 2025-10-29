import axios from "axios";

export interface CNPJData {
  cnpj: string;
  companyName: string;
  cnae: string;
  email?: string;
  phone?: string;
  status?: string;
}

/**
 * Fetches CNPJ data from BrasilAPI
 */
async function fetchFromBrasilAPI(cnpj: string): Promise<CNPJData | null> {
  try {
    const response = await axios.get(
      `https://brasilapi.com.br/api/cnpj/v1/${cnpj}`,
      { timeout: 10000 }
    );

    if (response.data) {
      const cnae_fiscal = response.data.cnae_fiscal_principal?.codigo || 
                         response.data.cnae_fiscal || 
                         "";
      
      return {
        cnpj: response.data.cnpj,
        companyName: response.data.razao_social || response.data.nome_fantasia || "Empresa",
        cnae: String(cnae_fiscal),
        status: response.data.situacao_cadastral,
      };
    }
    return null;
  } catch (error) {
    console.error("BrasilAPI error:", error);
    return null;
  }
}

/**
 * Fetches CNPJ data from Minha Receita (fallback)
 */
async function fetchFromMinhaReceita(cnpj: string): Promise<CNPJData | null> {
  try {
    const response = await axios.get(
      `https://minhareceita.org/${cnpj}`,
      { timeout: 10000 }
    );

    if (response.data) {
      const cnae_fiscal = response.data.cnae_fiscal_principal?.codigo || 
                         response.data.cnae_fiscal || 
                         "";
      
      return {
        cnpj: response.data.cnpj,
        companyName: response.data.razao_social || response.data.nome || "Empresa",
        cnae: String(cnae_fiscal),
        email: response.data.email || undefined,
        phone: response.data.telefone || undefined,
        status: response.data.situacao_cadastral,
      };
    }
    return null;
  } catch (error) {
    console.error("MinhaReceita error:", error);
    return null;
  }
}

/**
 * Fetches CNPJ data with automatic fallback
 * Tries BrasilAPI first, falls back to Minha Receita if it fails
 */
export async function fetchCNPJData(cnpj: string): Promise<CNPJData | null> {
  // Remove formatting
  const cleanCnpj = cnpj.replace(/\D/g, "");

  // Try BrasilAPI first
  console.log(`Attempting to fetch CNPJ ${cleanCnpj} from BrasilAPI...`);
  let data = await fetchFromBrasilAPI(cleanCnpj);

  if (data) {
    console.log("Successfully fetched from BrasilAPI");
    return data;
  }

  // Fallback to Minha Receita
  console.log(`BrasilAPI failed, trying Minha Receita...`);
  data = await fetchFromMinhaReceita(cleanCnpj);

  if (data) {
    console.log("Successfully fetched from Minha Receita");
    return data;
  }

  console.error("Both APIs failed to fetch CNPJ data");
  return null;
}

/**
 * Validates if a CNAE is in the allowed list
 */
export function isCNAEAllowed(cnae: string, allowedCnaes: string[]): boolean {
  if (!cnae || allowedCnaes.length === 0) {
    return false;
  }

  const cnaeString = String(cnae);
  
  if (!cnaeString || cnaeString.trim() === "") {
    return false;
  }

  // Normalize CNAE format (remove non-numeric/dash chars)
  const normalizedCnae = cnaeString.replace(/[^\d-\/]/g, "");

  return allowedCnaes.some((allowed) => {
    const normalizedAllowed = String(allowed).replace(/[^\d-\/]/g, "");
    return normalizedCnae === normalizedAllowed || normalizedCnae.startsWith(normalizedAllowed);
  });
}
