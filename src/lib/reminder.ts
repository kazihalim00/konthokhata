import { formatTaka } from "./bangla";
import { toWhatsAppNumber } from "./phone";

export interface ReminderInput {
  customerName: string;
  shopName: string;
  balance: number;
  bkashNumber?: string | null;
  statementUrl?: string | null;
  tone?: "polite" | "firm";
}

/** Polite Bangla reminder; firm tone for long-overdue dues. */
export function buildReminderText(r: ReminderInput): string {
  const greeting = `আসসালামু আলাইকুম ${r.customerName},`;
  const body =
    r.tone === "firm"
      ? `${r.shopName}-এ আপনার ${formatTaka(r.balance)} বাকি অনেক দিন ধরে জমে আছে। অনুগ্রহ করে এই সপ্তাহের মধ্যে পরিশোধ করুন।`
      : `${r.shopName}-এ আপনার মোট বাকি ${formatTaka(r.balance)}। সুবিধামতো সময়ে পরিশোধ করলে কৃতজ্ঞ থাকব।`;
  const lines = [greeting, body];
  if (r.bkashNumber) lines.push(`বিকাশ (Send Money): ${r.bkashNumber}, রেফারেন্সে আপনার নাম লিখুন।`);
  if (r.statementUrl) lines.push(`আপনার হিসাব দেখুন: ${r.statementUrl}`);
  lines.push("ধন্যবাদ।");
  return lines.join("\n");
}

export function whatsappLink(phone: string, text: string): string {
  return `https://wa.me/${toWhatsAppNumber(phone)}?text=${encodeURIComponent(text)}`;
}

export function smsLink(phone: string, text: string): string {
  return `sms:${phone}?body=${encodeURIComponent(text)}`;
}
