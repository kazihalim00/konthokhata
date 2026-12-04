// Explainable "is it safe to give baki?" score for a customer.
// Pure function over the customer's transactions; no AI key required.
import { toBanglaDigits, formatTaka } from "./bangla";

export interface Txn {
  type: "credit" | "payment";
  amount: number;
  createdAt: Date;
}

export type RiskLevel = "safe" | "watch" | "risky" | "new";

export interface RiskResult {
  score: number; // 0..100, higher = safer
  level: RiskLevel;
  balance: number;
  oldestUnpaidDays: number;
  avgRepayDays: number | null;
  daysSinceLastPayment: number | null;
  suggestedLimit: number;
  reasons: string[]; // Bangla, human readable
}

const DAY = 86_400_000;

export const RISK_LABEL_BN: Record<RiskLevel, string> = {
  safe: "নিরাপদ",
  watch: "সতর্ক থাকুন",
  risky: "ঝুঁকিপূর্ণ",
  new: "নতুন কাস্টমার",
};

export function computeBalance(txns: Txn[]): number {
  return txns.reduce((s, t) => s + (t.type === "credit" ? t.amount : -t.amount), 0);
}

export function assessRisk(txns: Txn[], now: Date = new Date()): RiskResult {
  const sorted = [...txns].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  const balance = computeBalance(sorted);

  // FIFO: payments settle the oldest credits first
  const open: { amount: number; at: Date }[] = [];
  const repayDurations: number[] = [];
  for (const t of sorted) {
    if (t.type === "credit") open.push({ amount: t.amount, at: t.createdAt });
    else {
      let left = t.amount;
      while (left > 0 && open.length) {
        const head = open[0];
        const used = Math.min(head.amount, left);
        head.amount -= used;
        left -= used;
        if (head.amount === 0) {
          repayDurations.push((t.createdAt.getTime() - head.at.getTime()) / DAY);
          open.shift();
        }
      }
    }
  }
  const oldestUnpaidDays = open.length ? Math.floor((now.getTime() - open[0].at.getTime()) / DAY) : 0;
  const avgRepayDays = repayDurations.length ? repayDurations.reduce((a, b) => a + b, 0) / repayDurations.length : null;
  const payments = sorted.filter((t) => t.type === "payment");
  const lastPayment = payments.at(-1);
  const daysSinceLastPayment = lastPayment ? Math.floor((now.getTime() - lastPayment.createdAt.getTime()) / DAY) : null;

  const since90 = now.getTime() - 90 * DAY;
  const credit90 = sorted.filter((t) => t.type === "credit" && t.createdAt.getTime() >= since90).reduce((s, t) => s + t.amount, 0);
  const paid90 = payments.filter((t) => t.createdAt.getTime() >= since90).reduce((s, t) => s + t.amount, 0);
  const monthlyPaid = paid90 / 3;

  const reasons: string[] = [];
  const credits = sorted.filter((t) => t.type === "credit");
  if (credits.length < 2 && payments.length === 0) {
    return {
      score: 60,
      level: "new",
      balance,
      oldestUnpaidDays,
      avgRepayDays,
      daysSinceLastPayment,
      suggestedLimit: 500,
      reasons: ["লেনদেনের ইতিহাস এখনো কম, তাই ছোট অংকে শুরু করুন"],
    };
  }

  let score = 100;
  if (balance <= 0) reasons.push("এখন কোনো বাকি নেই");

  if (oldestUnpaidDays > 90) {
    score -= 45;
    reasons.push(`${toBanglaDigits(oldestUnpaidDays)} দিনের পুরনো বাকি এখনো শোধ হয়নি`);
  } else if (oldestUnpaidDays > 60) {
    score -= 30;
    reasons.push(`${toBanglaDigits(oldestUnpaidDays)} দিনের পুরনো বাকি আছে`);
  } else if (oldestUnpaidDays > 30) {
    score -= 15;
    reasons.push(`এক মাসের বেশি পুরনো বাকি আছে`);
  }

  if (avgRepayDays !== null) {
    if (avgRepayDays <= 15) reasons.push(`সাধারণত ${toBanglaDigits(Math.max(1, Math.round(avgRepayDays)))} দিনের মধ্যে শোধ করেন`);
    else if (avgRepayDays > 45) {
      score -= 20;
      reasons.push(`শোধ করতে গড়ে ${toBanglaDigits(Math.round(avgRepayDays))} দিন লাগে`);
    } else if (avgRepayDays > 25) {
      score -= 10;
      reasons.push(`শোধ করতে গড়ে ${toBanglaDigits(Math.round(avgRepayDays))} দিন লাগে`);
    }
  }

  if (credit90 > 0) {
    const ratio = paid90 / credit90;
    if (ratio < 0.3) {
      score -= 20;
      reasons.push("গত ৩ মাসে বাকির তুলনায় খুব কম জমা দিয়েছেন");
    } else if (ratio < 0.6) {
      score -= 10;
      reasons.push("গত ৩ মাসে বাকির অর্ধেকের মতো জমা দিয়েছেন");
    } else if (ratio >= 0.9) reasons.push("গত ৩ মাসে নিয়মিত জমা দিয়েছেন");
  }

  if (balance > 0 && daysSinceLastPayment !== null && daysSinceLastPayment > 45) {
    score -= 10;
    reasons.push(`${toBanglaDigits(daysSinceLastPayment)} দিন ধরে কোনো জমা নেই`);
  } else if (balance > 0 && daysSinceLastPayment === null) {
    score -= 15;
    reasons.push("এখনো একবারও জমা দেননি");
  }

  score = Math.max(0, Math.min(100, Math.round(score)));
  const level: RiskLevel = score >= 70 ? "safe" : score >= 40 ? "watch" : "risky";

  // Suggested limit: ~1.5 months of what they actually pay, rounded to 100, floor 300
  const base = monthlyPaid > 0 ? monthlyPaid * 1.5 : 500;
  const factor = level === "safe" ? 1 : level === "watch" ? 0.6 : 0.25;
  const suggestedLimit = Math.max(300, Math.round((base * factor) / 100) * 100);
  if (level !== "safe" && balance > suggestedLimit) reasons.push(`বর্তমান বাকি (${formatTaka(balance)}) প্রস্তাবিত সীমার বেশি`);

  return { score, level, balance, oldestUnpaidDays, avgRepayDays, daysSinceLastPayment, suggestedLimit, reasons };
}
