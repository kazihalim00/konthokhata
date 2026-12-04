import { toAsciiDigits } from "./bangla";

/** Normalize a Bangladeshi mobile number to 01XXXXXXXXX, or null if invalid. */
export function normalizeBdPhone(input: string | null | undefined): string | null {
  if (!input) return null;
  let p = toAsciiDigits(input).replace(/[^\d+]/g, "");
  if (p.startsWith("+880")) p = "0" + p.slice(4);
  else if (p.startsWith("880")) p = "0" + p.slice(3);
  return /^01[3-9]\d{8}$/.test(p) ? p : null;
}

/** 01XXXXXXXXX -> 8801XXXXXXXXX for wa.me links */
export function toWhatsAppNumber(phone: string): string {
  return "88" + phone;
}
