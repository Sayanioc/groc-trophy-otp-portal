export function normalizeIndianPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10 && /^[6-9]/.test(digits)) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith("91") && /^[6-9]/.test(digits.slice(2))) return `+${digits}`;
  return null;
}
export function maskPhone(phone: string): string {
  return phone.length >= 6 ? `${phone.slice(0, 3)}••••••${phone.slice(-4)}` : "••••";
}
