// Decides, for the daily auto-reminder run, who should get a message today.
// Pure and explainable so it can be unit-tested and shown to the shop owner.
import { isGoodDay, type PayPattern } from "./payday";

const DAY = 86_400_000;

export interface AutoCandidate {
  balance: number;
  autoRemind: boolean;
  everyDays: number;
  lastReminderAt: Date | null;
  lastPaymentAt: Date | null;
  payPattern: PayPattern | null;
}

export type AutoDecision =
  | { send: true; tone: "polite" | "firm"; reason: "goodDay" | "interval" | "overdue" }
  | { send: false; reason: "off" | "noDue" | "tooSoon" | "waitGoodDay" };

/** Minimum gap so a customer is never messaged more often than this, whatever the setting. */
export const MIN_GAP_DAYS = 3;
export const EVERY_DAYS_OPTIONS = [3, 7, 15, 30] as const;

export function decideAutoReminder(c: AutoCandidate, now: Date): AutoDecision {
  if (!c.autoRemind) return { send: false, reason: "off" };
  if (c.balance <= 0) return { send: false, reason: "noDue" };
  const every = Math.max(MIN_GAP_DAYS, c.everyDays);
  const sinceLast = c.lastReminderAt ? (now.getTime() - c.lastReminderAt.getTime()) / DAY : Infinity;
  if (sinceLast < every - 0.25) return { send: false, reason: "tooSoon" };

  const sincePaid = c.lastPaymentAt ? (now.getTime() - c.lastPaymentAt.getTime()) / DAY : Infinity;
  const tone = sincePaid > 60 ? "firm" : "polite";

  // If we know when they usually pay, wait for that day, but never more than a week extra.
  if (c.payPattern) {
    if (isGoodDay(c.payPattern, now)) return { send: true, tone, reason: "goodDay" };
    if (sinceLast < every + 7) return { send: false, reason: "waitGoodDay" };
    return { send: true, tone, reason: "overdue" };
  }
  return { send: true, tone, reason: "interval" };
}

/** When the next automatic reminder is expected (for display only). */
export function nextAutoDate(c: Pick<AutoCandidate, "everyDays" | "lastReminderAt" | "payPattern">, now: Date, goodDayFrom: (p: NonNullable<AutoCandidate["payPattern"]>, d: Date) => Date): Date {
  const every = Math.max(MIN_GAP_DAYS, c.everyDays);
  const earliest = c.lastReminderAt ? new Date(Math.max(now.getTime(), c.lastReminderAt.getTime() + every * DAY)) : now;
  if (!c.payPattern) return earliest;
  const good = goodDayFrom(c.payPattern, earliest);
  const cap = new Date(earliest.getTime() + 7 * DAY);
  return good < cap ? good : cap;
}
