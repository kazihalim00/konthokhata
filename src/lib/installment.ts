import { formatTaka, toBanglaDigits } from "./bangla";
import { formatShortDateBn } from "./time";

export type Frequency = "weekly" | "biweekly" | "monthly";

export interface Installment {
  no: number;
  amount: number;
  due: Date;
}

const STEP_DAYS: Record<Frequency, number> = { weekly: 7, biweekly: 15, monthly: 30 };
export const FREQUENCY_BN: Record<Frequency, string> = { weekly: "প্রতি সপ্তাহে", biweekly: "১৫ দিন পরপর", monthly: "প্রতি মাসে" };
export const FREQUENCY_EN: Record<Frequency, string> = { weekly: "Weekly", biweekly: "Every 15 days", monthly: "Monthly" };

/**
 * Split a due into easy installments. Amounts are rounded to ৳10 (shopkeepers
 * don't ask for ৳333), and the last installment absorbs the remainder so the
 * plan always sums exactly to the balance.
 */
export function buildInstallmentPlan(balance: number, count: number, frequency: Frequency, start: Date): Installment[] {
  if (balance <= 0 || count < 1) return [];
  const n = Math.min(Math.max(Math.floor(count), 1), 12);
  const base = n === 1 ? balance : Math.max(Math.floor(balance / n / 10) * 10, 10);
  const plan: Installment[] = [];
  let left = balance;
  for (let i = 0; i < n && left > 0; i++) {
    const amount = i === n - 1 ? left : Math.min(base, left);
    left -= amount;
    plan.push({ no: i + 1, amount, due: new Date(start.getTime() + (i + 1) * STEP_DAYS[frequency] * 86_400_000) });
  }
  return plan;
}

export function buildInstallmentText(opts: {
  customerName: string;
  shopName: string;
  balance: number;
  plan: Installment[];
  frequency: Frequency;
  bkashNumber?: string | null;
}): string {
  const { plan } = opts;
  const lines = [
    `আসসালামু আলাইকুম ${opts.customerName},`,
    `${opts.shopName}-এ আপনার মোট বাকি ${formatTaka(opts.balance)}। একবারে দেওয়া কষ্ট হলে ${toBanglaDigits(plan.length)} কিস্তিতে ${FREQUENCY_BN[opts.frequency]} দিতে পারেন:`,
    ...plan.map((p) => `${toBanglaDigits(p.no)}) ${formatShortDateBn(p.due)}: ${formatTaka(p.amount)}`),
  ];
  if (opts.bkashNumber) lines.push(`বিকাশ (Send Money): ${opts.bkashNumber}`);
  lines.push("রাজি থাকলে একটা উত্তর দিন। ধন্যবাদ।");
  return lines.join("\n");
}
