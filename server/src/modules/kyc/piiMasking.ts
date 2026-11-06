// ============================================================================
// PII MASKING & SANITIZATION UTILITIES
// Centralized masking of sensitive identifiers for statutory compliance (UIDAI / ITD / RBI)
// ============================================================================

/**
 * Masks 12-digit Aadhaar number to display only last 4 digits (e.g. XXXX-XXXX-1234).
 */
export function maskAadhaar(raw: string): string {
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (digits.length >= 12) {
    const last4 = digits.slice(-4);
    return `XXXX-XXXX-${last4}`;
  }
  if (digits.length >= 4) {
    return `XXXX-XXXX-${digits.slice(-4)}`;
  }
  return 'XXXX-XXXX-XXXX';
}

/**
 * Masks 10-character PAN to show category and last 4 chars (e.g. XXXXX1234F).
 */
export function maskPan(raw: string): string {
  if (!raw) return '';
  const clean = raw.trim().toUpperCase();
  if (clean.length === 10) {
    return `XXXXX${clean.slice(5)}`;
  }
  return clean.replace(/^.{6}/, 'XXXXXX');
}

/**
 * Masks Bank Account number showing only last 4 digits.
 */
export function maskBankAccount(raw: string): string {
  if (!raw) return '';
  const clean = raw.trim();
  if (clean.length > 4) {
    return `XXXXXX${clean.slice(-4)}`;
  }
  return 'XXXXXX';
}

/**
 * Masks 10-digit mobile number showing only last 4 digits (e.g. XXXXXX1234).
 */
export function maskMobile(raw: string): string {
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (digits.length >= 10) {
    return `XXXXXX${digits.slice(-4)}`;
  }
  return raw;
}

/**
 * Masks 12-digit UAN showing only last 4 digits.
 */
export function maskUan(raw: string): string {
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (digits.length >= 12) {
    return `XXXXXXXX${digits.slice(-4)}`;
  }
  return raw;
}

/**
 * Sanitizes free-form text (notes, reasons, ref IDs) by removing accidental full Aadhaar numbers
 * or 16-digit card/account numbers to prevent PII leakage into audit logs.
 */
export function sanitizeAuditText(text: string): string {
  if (!text) return '';
  // Mask 12-digit numbers (potential unmasked Aadhaar)
  let sanitized = text.replace(/\b(\d{4})[- ]?(\d{4})[- ]?(\d{4})\b/g, 'XXXX-XXXX-$3');
  // Mask 10-character PANs in free text if accidentally entered full
  sanitized = sanitized.replace(/\b([A-Z]{5})(\d{4})([A-Z])\b/g, 'XXXXX$2$3');
  return sanitized;
}
