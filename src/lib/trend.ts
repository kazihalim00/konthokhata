import { dhakaParts } from "./time";

export interface TrendDay {
  key: string; // YYYY-MM-DD in Dhaka time
  day: number;
  credit: number;
  payment: number;
}

const keyOf = (d: Date) => {
  const p = dhakaParts(d);
  return `${p.year}-${String(p.month + 1).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
};

/** Credit given vs collected per Dhaka calendar day for the last `days` days (oldest first). */
export function buildDailyTrend(
  txns: { type: "credit" | "payment" | string; amount: number; createdAt: Date }[],
  now: Date,
  days = 14,
): TrendDay[] {
  const out: TrendDay[] = [];
  const index = new Map<string, TrendDay>();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86_400_000);
    const row = { key: keyOf(d), day: dhakaParts(d).day, credit: 0, payment: 0 };
    out.push(row);
    index.set(row.key, row);
  }
  for (const t of txns) {
    const row = index.get(keyOf(t.createdAt));
    if (!row) continue;
    if (t.type === "credit") row.credit += t.amount;
    else if (t.type === "payment") row.payment += t.amount;
  }
  return out;
}

