import { describe, expect, it } from "vitest";
import { decideAutoReminder, nextAutoDate, type AutoCandidate } from "@/lib/auto-remind";
import { nextGoodDay } from "@/lib/payday";

const now = new Date("2026-12-05T04:00:00Z"); // Sat 10:00 Dhaka
const daysAgo = (d: number) => new Date(now.getTime() - d * 86_400_000);
const base: AutoCandidate = { balance: 500, autoRemind: true, everyDays: 7, lastReminderAt: null, lastPaymentAt: daysAgo(10), payPattern: null };

describe("decideAutoReminder", () => {
  it("does nothing when off or nothing is due", () => {
    expect(decideAutoReminder({ ...base, autoRemind: false }, now)).toMatchObject({ send: false, reason: "off" });
    expect(decideAutoReminder({ ...base, balance: 0 }, now)).toMatchObject({ send: false, reason: "noDue" });
  });
  it("sends on the interval and respects the gap", () => {
    expect(decideAutoReminder(base, now)).toMatchObject({ send: true, tone: "polite" });
    expect(decideAutoReminder({ ...base, lastReminderAt: daysAgo(3) }, now)).toMatchObject({ send: false, reason: "tooSoon" });
    expect(decideAutoReminder({ ...base, lastReminderAt: daysAgo(7) }, now)).toMatchObject({ send: true });
  });
  it("never messages more often than every 3 days", () => {
    expect(decideAutoReminder({ ...base, everyDays: 1, lastReminderAt: daysAgo(2) }, now)).toMatchObject({ send: false });
  });
  it("is firm when nothing was paid for two months", () => {
    expect(decideAutoReminder({ ...base, lastPaymentAt: daysAgo(70) }, now)).toMatchObject({ send: true, tone: "firm" });
  });
  it("waits for the customer's usual pay day, but not forever", () => {
    const tuesday = { kind: "weekday", weekday: 2, share: 0.8, count: 5 } as const;
    const saturday = { kind: "weekday", weekday: 6, share: 0.8, count: 5 } as const;
    expect(decideAutoReminder({ ...base, payPattern: saturday, lastReminderAt: daysAgo(8) }, now)).toMatchObject({ send: true, reason: "goodDay" });
    expect(decideAutoReminder({ ...base, payPattern: tuesday, lastReminderAt: daysAgo(8) }, now)).toMatchObject({ send: false, reason: "waitGoodDay" });
    expect(decideAutoReminder({ ...base, payPattern: tuesday, lastReminderAt: daysAgo(15) }, now)).toMatchObject({ send: true, reason: "overdue" });
  });
});

describe("nextAutoDate", () => {
  it("is last reminder + interval, moved to the pay day when known", () => {
    expect(nextAutoDate({ everyDays: 7, lastReminderAt: daysAgo(2), payPattern: null }, now, nextGoodDay).toISOString()).toBe(new Date(now.getTime() + 5 * 86_400_000).toISOString());
    const tuesday = { kind: "weekday", weekday: 2, share: 0.8, count: 5 } as const;
    const d = nextAutoDate({ everyDays: 7, lastReminderAt: null, payPattern: tuesday }, now, nextGoodDay);
    expect(new Date(d.getTime() + 6 * 3600_000).getUTCDay()).toBe(2);
  });
});
