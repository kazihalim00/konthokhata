// "When is this customer most likely to pay?" from their own payment history.
// Many customers pay right after salary day or on a fixed market day, so asking
// then works better than asking at random. Pure, explainable, no AI key needed.
import { dhakaParts } from "./time";

export type PayPattern =
  | { kind: "monthDays"; from: number; to: number; share: number; count: number }
  | { kind: "weekday"; weekday: number; share: number; count: number };

const DAY = 86_400_000;
const OFFSET = 6 * 60 * 60 * 1000;

export const WEEKDAYS_BN = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"];
export const WEEKDAYS_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const weekdayDhaka = (d: Date) => new Date(d.getTime() + OFFSET).getUTCDay();

/** Needs at least 3 payments; returns the strongest pattern or null. */
export function findPayPattern(payments: Date[]): PayPattern | null {
  const n = payments.length;
  if (n < 3) return null;

  // 1) a 7-day window of the month (wraps around month end)
  const days = payments.map((d) => dhakaParts(d).day);
  let best = { from: 1, hits: 0 };
  for (let start = 1; start <= 31; start++) {
    const hits = days.filter((d) => ((d - start + 31) % 31) < 7).length;
    if (hits > best.hits) best = { from: start, hits };
  }
  const monthShare = best.hits / n;

  // 2) a weekday (weekly haat / payday)
  const counts = new Array(7).fill(0);
  payments.forEach((d) => counts[weekdayDhaka(d)]++);
  const wd = counts.indexOf(Math.max(...counts));
  const weekShare = counts[wd] / n;

  // A 7-day window catches ~23% by chance, a weekday ~14%: demand a clear signal.
  if (monthShare >= 0.6 && best.hits >= 3 && monthShare >= weekShare) {
    const to = ((best.from + 5) % 31) + 1;
    return { kind: "monthDays", from: best.from, to, share: monthShare, count: n };
  }
  if (weekShare >= 0.5 && counts[wd] >= 3) return { kind: "weekday", weekday: wd, share: weekShare, count: n };
  return null;
}

/** Is `now` inside the pattern's good time? */
export function isGoodDay(p: PayPattern, now: Date): boolean {
  if (p.kind === "weekday") return weekdayDhaka(now) === p.weekday;
  const d = dhakaParts(now).day;
  return ((d - p.from + 31) % 31) < 7;
}

/** Next date (start of the good time) from now; today if we are inside it. */
export function nextGoodDay(p: PayPattern, now: Date): Date {
  for (let i = 0; i < 40; i++) {
    const d = new Date(now.getTime() + i * DAY);
    if (p.kind === "weekday" ? weekdayDhaka(d) === p.weekday : dhakaParts(d).day === p.from || (i === 0 && isGoodDay(p, d))) return d;
  }
  return now;
}

export function describePattern(p: PayPattern, lang: "bn" | "en", n: (v: number) => string): string {
  const pct = Math.round(p.share * 100);
  if (p.kind === "weekday")
    return lang === "en"
      ? `Usually pays on ${WEEKDAYS_EN[p.weekday]} (${pct}% of ${p.count} payments)`
      : `সাধারণত ${WEEKDAYS_BN[p.weekday]} টাকা দেন (${n(p.count)}টি জমার ${n(pct)}%)`;
  return lang === "en"
    ? `Usually pays between day ${p.from} and ${p.to} of the month (${pct}% of ${p.count} payments)`
    : `সাধারণত মাসের ${n(p.from)} থেকে ${n(p.to)} তারিখের মধ্যে টাকা দেন (${n(p.count)}টি জমার ${n(pct)}%)`;
}
