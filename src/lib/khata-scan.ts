// Reads a photo of a paper khata (handwritten Bangla ledger page) into rows.
// The model only transcribes; every row is shown to the shop owner to check
// and edit before anything is saved.
import { parseBanglaNumber, toAsciiDigits } from "./bangla";

export interface ScanRow {
  name: string;
  amount: number;
  type: "credit" | "payment";
  note: string | null;
}

/** Adds the shop's known customers so the model can snap messy handwriting to real names. */
export function buildScanPrompt(knownNames: string[]): string {
  const names = knownNames.slice(0, 300).map((n) => n.replace(/[\n"]/g, " ").trim()).filter(Boolean);
  if (!names.length) return SCAN_PROMPT;
  return `${SCAN_PROMPT}

This shop already has these customers (one per line). If a written name is the same person (same name, a nickname,
a shortened form, a different spelling, or written in English letters), return the name EXACTLY as listed here:
${names.join("\n")}`;
}

export const SCAN_PROMPT = `This is a photo of a page from a Bangladeshi shopkeeper's handwritten credit ledger (হালখাতা / বাকির খাতা).
Transcribe every line that has a customer name and an amount.
- name: the customer's name. The handwriting is usually Bangla (বাংলা) script, often hurried. Read each
  letter carefully, including যুক্তাক্ষর (conjuncts), কার signs (া ি ী ু ূ ে ো) and ং ঁ ্. Return the name in Bangla
  script, correctly spelled as a common Bangladeshi name (e.g. "করিম মিয়া", "রহিমা বেগম", "মোস্তফা"). Keep
  honorifics such as ভাই, চাচা, আপা if written. Do not translate names into English.
- amount: the money amount as a whole number of taka (Bangla digits ০-৯ allowed in the photo; return Western digits).
- type: "payment" if the line says জমা, পরিশোধ, দিল, দিয়েছে, ফেরত or is in a "জমা" column; otherwise "credit" (বাকি / due / goods taken).
- note: items or date written on that line, else empty.
If a line is crossed out, skip it. If nothing is readable, return an empty list. Do not invent lines.`;

export const SCAN_SCHEMA = {
  type: "OBJECT",
  properties: {
    rows: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          name: { type: "STRING" },
          amount: { type: "NUMBER" },
          type: { type: "STRING", enum: ["credit", "payment"] },
          note: { type: "STRING" },
        },
        required: ["name", "amount", "type"],
      },
    },
  },
  required: ["rows"],
} as const;

const MAX_ROWS = 100;

/** Cleans whatever the model returned into safe, bounded rows. */
export function normalizeScan(raw: unknown): ScanRow[] {
  const list = (raw && typeof raw === "object" && Array.isArray((raw as { rows?: unknown }).rows) ? (raw as { rows: unknown[] }).rows : []) as Record<string, unknown>[];
  const out: ScanRow[] = [];
  for (const r of list) {
    if (!r || typeof r !== "object") continue;
    const name = String(r.name ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
    let amount: number | null = null;
    if (typeof r.amount === "number") amount = r.amount;
    else if (typeof r.amount === "string") {
      const ascii = toAsciiDigits(r.amount).replace(/[,\s৳]/g, "");
      amount = /^\d+(\.\d+)?$/.test(ascii) ? Number(ascii) : parseBanglaNumber(r.amount);
    }
    if (!name || amount == null || !Number.isFinite(amount)) continue;
    amount = Math.round(amount);
    if (amount <= 0 || amount > 10_000_000) continue;
    const note = String(r.note ?? "").trim().slice(0, 120) || null;
    out.push({ name, amount, type: r.type === "payment" ? "payment" : "credit", note });
    if (out.length >= MAX_ROWS) break;
  }
  return out;
}
