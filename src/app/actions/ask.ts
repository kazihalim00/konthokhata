"use server";

import { answerQuestion, detectQuestion } from "@/lib/ask";
import { requireShop } from "@/lib/dal";
import { getPrefs } from "@/lib/i18n-server";
import { getAskData } from "@/lib/queries";

export type AskResult = { ok: true; text: string; customerId?: string } | { ok: false; error: string };

/** Answers a spoken question about this shop's ledger. Read-only. */
export async function askLedger(question: string): Promise<AskResult> {
  const shop = await requireShop();
  const { lang } = await getPrefs();
  const q = detectQuestion(String(question ?? "").slice(0, 300));
  if (!q) return { ok: false, error: lang === "bn" ? "এটা প্রশ্ন মনে হচ্ছে না।" : "That doesn't look like a question." };
  const data = await getAskData(shop.id);
  return { ok: true, ...answerQuestion(q, data, lang) };
}
