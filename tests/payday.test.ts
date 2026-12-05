import { describe, expect, it } from "vitest";
import { findPayPattern, isGoodDay, nextGoodDay } from "@/lib/payday";

// 6 AM UTC = noon in Dhaka
const d = (s: string) => new Date(`${s}T06:00:00Z`);

describe("pay-day pattern", () => {
  it("finds a salary-week pattern", () => {
    const p = findPayPattern([d("2026-08-11"), d("2026-09-10"), d("2026-10-12"), d("2026-11-11"), d("2026-11-25")]);
    expect(p?.kind).toBe("monthDays");
    if (p?.kind === "monthDays") expect(p.from).toBeLessThanOrEqual(10);
    expect(isGoodDay(p!, d("2026-12-12"))).toBe(true);
    expect(isGoodDay(p!, d("2026-12-25"))).toBe(false);
    expect(nextGoodDay(p!, d("2026-12-01")).getTime()).toBeGreaterThan(d("2026-12-01").getTime());
  });

  it("finds a weekday (haat day) pattern", () => {
    // Fridays spread over the month
    const p = findPayPattern([d("2026-10-02"), d("2026-10-16"), d("2026-10-30"), d("2026-11-13"), d("2026-11-21")]);
    expect(p).toMatchObject({ kind: "weekday", weekday: 5 });
  });

  it("returns null without enough data or a clear signal", () => {
    expect(findPayPattern([d("2026-10-02"), d("2026-10-16")])).toBeNull();
    expect(findPayPattern([d("2026-09-01"), d("2026-09-14"), d("2026-10-22"), d("2026-11-06"), d("2026-11-27")])).toBeNull();
  });
});
