/**
 * Clean up a phone number typed into a public form, or return null when it
 * is not a plausible number. Keeps the caller's own formatting (spaces,
 * dashes, dots, brackets, a leading +) so the studio sees what they typed,
 * collapses repeated spaces, and requires 7 to 15 digits (15 is the
 * international maximum). Pure, so the form and the API share it.
 */
export function normalizePhone(raw: string): string | null {
  const value = raw.trim().replace(/\s+/g, " ");
  if (!value || value.length > 32) return null;
  if (!/^\+?[\d\s().-]+$/.test(value)) return null;
  const digits = value.replace(/\D/g, "").length;
  return digits >= 7 && digits <= 15 ? value : null;
}
