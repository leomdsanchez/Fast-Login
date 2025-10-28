import { randomBytes } from "crypto";

/**
 * Generates a secure random password
 * Format: XXXX-XXXX-XXXX (12 alphanumeric characters)
 */
export function generatePassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Excluding similar-looking chars
  const length = 12;
  let password = "";

  const bytes = randomBytes(length);
  for (let i = 0; i < length; i++) {
    password += chars[bytes[i] % chars.length];
  }

  // Format as XXXX-XXXX-XXXX
  return `${password.slice(0, 4)}-${password.slice(4, 8)}-${password.slice(8, 12)}`;
}

/**
 * Validates CNPJ format (basic check)
 */
export function isValidCNPJFormat(cnpj: string): boolean {
  const cleaned = cnpj.replace(/\D/g, "");
  return cleaned.length === 14;
}

/**
 * Formats CNPJ for display
 */
export function formatCNPJ(cnpj: string): string {
  const cleaned = cnpj.replace(/\D/g, "");
  return cleaned.replace(
    /^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,
    "$1.$2.$3/$4-$5"
  );
}
