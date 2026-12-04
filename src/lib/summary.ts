// Monthly Bangla business summary ("মাসের হিসাব") – generated from data, readable aloud.
import { formatTaka as fmtTaka, toBanglaDigits, MONTHS_BN, MONTHS_EN } from "./bangla";
import { dhakaParts, sameDhakaMonth } from "./time";

export interface SummaryTxn {
  customerId: string;
  customerName: string;
  type: "credit" | "payment";
  amount: number;
  createdAt: Date;
}

export interface MonthlySummary {
  monthLabel: string;
  creditGiven: number;
  collected: number;
  collectionRate: number | null; // collected / creditGiven
  prevCollected: number;
  activeCustomers: number;
  totalOutstanding: number;
  topPayer: { name: string; amount: number } | null;
  topDebtor: { name: string; amount: number } | null;
  dailyCollected: number[]; // per day of month
  lines: string[]; // Bangla sentences
  tips: string[];
}

export function buildMonthlySummary(
  txns: SummaryTxn[],
  balances: { name: string; balance: number }[],
  year: number,
  month: number, // 0-based
  asOfDay?: number, // when the month is still running: compare with the same days of last month
  lang: "bn" | "en" = "bn",
): MonthlySummary {
  const R = (bn: string, en: string) => (lang === "en" ? en : bn);
  const N = (v: number) => (lang === "en" ? String(v) : toBanglaDigits(v));
  const formatTaka = (v: number) => fmtTaka(v, { lang });
  const inMonth = sameDhakaMonth;
  const prevY = month === 0 ? year - 1 : year;
  const prevM = month === 0 ? 11 : month - 1;

  const cur = txns.filter((t) => inMonth(t.createdAt, year, month));
  const prev = txns.filter((t) => inMonth(t.createdAt, prevY, prevM) && (!asOfDay || dhakaParts(t.createdAt).day <= asOfDay));
  const sum = (arr: SummaryTxn[], type: "credit" | "payment") => arr.filter((t) => t.type === type).reduce((s, t) => s + t.amount, 0);

  const creditGiven = sum(cur, "credit");
  const collected = sum(cur, "payment");
  const prevCollected = sum(prev, "payment");
  const collectionRate = creditGiven > 0 ? collected / creditGiven : null;
  const activeCustomers = new Set(cur.map((t) => t.customerId)).size;
  const totalOutstanding = balances.reduce((s, b) => s + Math.max(0, b.balance), 0);

  const payerTotals = new Map<string, number>();
  cur.filter((t) => t.type === "payment").forEach((t) => payerTotals.set(t.customerName, (payerTotals.get(t.customerName) ?? 0) + t.amount));
  const topPayerEntry = [...payerTotals.entries()].sort((a, b) => b[1] - a[1])[0];
  const topDebtorEntry = [...balances].sort((a, b) => b.balance - a.balance)[0];

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const dailyCollected = new Array(daysInMonth).fill(0);
  cur.filter((t) => t.type === "payment").forEach((t) => (dailyCollected[dhakaParts(t.createdAt).day - 1] += t.amount));

  const monthLabel = lang === "en" ? `${MONTHS_EN[month]} ${year}` : `${MONTHS_BN[month]} ${toBanglaDigits(year)}`;
  const lines: string[] = [];
  const tips: string[] = [];

  if (cur.length === 0) {
    lines.push(R(`${monthLabel} মাসে এখনো কোনো লেনদেন লেখা হয়নি।`, `No transactions recorded in ${monthLabel} yet.`));
  } else {
    lines.push(R(`${monthLabel} মাসে আপনি মোট ${formatTaka(creditGiven)} বাকি দিয়েছেন এবং ${formatTaka(collected)} আদায় করেছেন।`, `In ${monthLabel} you gave ${formatTaka(creditGiven)} on credit and collected ${formatTaka(collected)}.`));
    if (collectionRate !== null) {
      const pct = Math.round(collectionRate * 100);
      if (pct > 100) lines.push(R("এই মাসে নতুন বাকির চেয়ে আদায় বেশি হয়েছে, তাই পুরনো বাকিও কমছে।", "You collected more than you lent this month, so old dues are going down too."));
      else lines.push(R(`অর্থাৎ যত বাকি দিয়েছেন, তার ${N(pct)}% ফেরত এসেছে।`, `That means ${pct}% of the credit came back.`));
      if (pct < 60) tips.push(R("আদায় কম হচ্ছে। যাদের বাকি পুরনো, তাদের আজই WhatsApp রিমাইন্ডার পাঠান।", "Collection is low. Send a WhatsApp reminder today to customers with old dues."));
      else if (pct >= 90) tips.push(R("দারুণ! বাকি আদায় খুব ভালো চলছে।", "Great! Collection is going very well."));
    }
    if (prevCollected > 0) {
      const diff = collected - prevCollected;
      const pct = Math.round((Math.abs(diff) / prevCollected) * 100);
      const period = asOfDay ? `গত মাসের প্রথম ${N(asOfDay)} দিনের` : "গত মাসের";
      const periodEn = asOfDay ? `the first ${asOfDay} days of last month` : "last month";
      if (diff >= 0) lines.push(R(`${period} চেয়ে আদায় ${N(pct)}% বেশি।`, `Collection is ${pct}% higher than ${periodEn}.`));
      else lines.push(R(`${period} চেয়ে আদায় ${N(pct)}% কম।`, `Collection is ${pct}% lower than ${periodEn}.`));
    }
    lines.push(R(`এই মাসে ${N(activeCustomers)} জন কাস্টমারের সাথে লেনদেন হয়েছে।`, `You traded with ${activeCustomers} customers this month.`));
    if (topPayerEntry) lines.push(R(`সবচেয়ে বেশি জমা দিয়েছেন ${topPayerEntry[0]}, ${formatTaka(topPayerEntry[1])}।`, `Top payer: ${topPayerEntry[0]}, ${formatTaka(topPayerEntry[1])}.`));
  }
  lines.push(R(`সব মিলিয়ে বাজারে এখন আপনার পাওনা ${formatTaka(totalOutstanding)}।`, `In total, customers now owe you ${formatTaka(totalOutstanding)}.`));
  if (topDebtorEntry && topDebtorEntry.balance > 0) {
    lines.push(R(`সবচেয়ে বেশি বাকি ${topDebtorEntry.name}-এর কাছে, ${formatTaka(topDebtorEntry.balance)}।`, `${topDebtorEntry.name} owes the most: ${formatTaka(topDebtorEntry.balance)}.`));
    if (totalOutstanding > 0 && topDebtorEntry.balance / totalOutstanding > 0.3)
      tips.push(R(`মোট পাওনার বড় অংশ একজনের কাছে আটকে আছে। ${topDebtorEntry.name}-এর সাথে কিস্তিতে শোধের কথা বলুন।`, `A big share of your dues is stuck with one person. Offer ${topDebtorEntry.name} an installment plan.`));
  }

  return {
    monthLabel,
    creditGiven,
    collected,
    collectionRate,
    prevCollected,
    activeCustomers,
    totalOutstanding,
    topPayer: topPayerEntry ? { name: topPayerEntry[0], amount: topPayerEntry[1] } : null,
    topDebtor: topDebtorEntry && topDebtorEntry.balance > 0 ? { name: topDebtorEntry.name, amount: topDebtorEntry.balance } : null,
    dailyCollected,
    lines,
    tips,
  };
}

/** Text-to-speech friendly version (Bangla TTS reads "৳" poorly, so use "টাকা"). */
export function speakable(lines: string[]): string {
  return lines.join(" ").replace(/৳([০-৯,]+)/g, "$1 টাকা").replace(/৳([0-9,]+)/g, "$1 taka");
}
