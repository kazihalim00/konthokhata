// "I paid" claims sent by customers from their statement page.
export const CLAIM_METHODS = ["bkash", "nagad", "rocket", "cash", "other"] as const;
export type ClaimMethod = (typeof CLAIM_METHODS)[number];
export const isClaimMethod = (v: unknown): v is ClaimMethod => CLAIM_METHODS.includes(v as ClaimMethod);

/** Mobile banking needs a transaction ID so the owner can check it in their app. */
export const needsTrxId = (m: ClaimMethod) => m === "bkash" || m === "nagad" || m === "rocket";

/** bKash TrxIDs are 10 letters/digits, Nagad 8; accept 6..20 and normalise spacing/case. */
export function normalizeTrxId(input: string | null | undefined): string | null {
  if (!input) return null;
  const s = input
    .replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)))
    .replace(/^\s*(trx\s*id|txn\s*id|trxid|txnid)\s*[:：-]?\s*/i, "")
    .replace(/[\s-]/g, "")
    .toUpperCase();
  return /^[A-Z0-9]{6,20}$/.test(s) ? s : null;
}

export function methodLabel(m: ClaimMethod, lang: "bn" | "en" = "bn"): string {
  const bn = { bkash: "বিকাশ", nagad: "নগদ", rocket: "রকেট", cash: "হাতে নগদ", other: "অন্যভাবে" };
  const en = { bkash: "bKash", nagad: "Nagad", rocket: "Rocket", cash: "Cash", other: "Other" };
  return (lang === "bn" ? bn : en)[m];
}

/** Note written on the ledger entry when the owner confirms a claim. */
export function claimNote(m: ClaimMethod, trxId: string | null): string {
  return `${methodLabel(m)}${trxId ? ` · TrxID ${trxId}` : ""} · কাস্টমার জানিয়েছেন`;
}

export const MAX_PENDING_PER_CUSTOMER = 3;
export const MAX_CLAIM_AMOUNT = 1_000_000;
