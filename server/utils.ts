import { randomBytes } from "crypto";

/**
 * Generates a secure random password
 * Requirements:
 * - Minimum 12 characters
 * - At least 1 uppercase letter (A-Z)
 * - At least 1 lowercase letter (a-z)
 * - At least 1 number (0-9)
 * - At least 1 special character (!@#$%&*)
 * Format: Xxxx-9xxx-Xxxx (easy to read and type)
 */
export function generatePassword(): string {
  const uppercase = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // Excluding I, O (confusing with 1, 0)
  const lowercase = "abcdefghijkmnopqrstuvwxyz"; // Excluding l (confusing with 1)
  const numbers = "23456789"; // Excluding 0, 1 (confusing with O, I, l)
  const special = "!@#$%&*";
  
  // Ensure at least one of each required type
  let password = "";
  
  // Position 0: Uppercase (start strong)
  password += uppercase[randomBytes(1)[0] % uppercase.length];
  
  // Position 1-3: Mix of lowercase and numbers
  password += lowercase[randomBytes(1)[0] % lowercase.length];
  password += lowercase[randomBytes(1)[0] % lowercase.length];
  password += numbers[randomBytes(1)[0] % numbers.length];
  
  // Position 4: Dash separator
  password += "-";
  
  // Position 5: Special character (required)
  password += special[randomBytes(1)[0] % special.length];
  
  // Position 6-8: Mix of lowercase and numbers
  password += lowercase[randomBytes(1)[0] % lowercase.length];
  password += numbers[randomBytes(1)[0] % numbers.length];
  password += lowercase[randomBytes(1)[0] % lowercase.length];
  
  // Position 9: Dash separator
  password += "-";
  
  // Position 10: Uppercase
  password += uppercase[randomBytes(1)[0] % uppercase.length];
  
  // Position 11-13: Mix of lowercase and numbers
  password += lowercase[randomBytes(1)[0] % lowercase.length];
  password += numbers[randomBytes(1)[0] % numbers.length];
  password += lowercase[randomBytes(1)[0] % lowercase.length];
  
  // Result: Format like "Abc4-@n7e-Tk5m" (14 chars with dashes, 12 without)
  // ✅ Uppercase: A, T
  // ✅ Lowercase: b, c, n, e, k, m
  // ✅ Numbers: 4, 7, 5
  // ✅ Special: @
  // ✅ Total: 14 characters (12 + 2 dashes)
  
  return password;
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
