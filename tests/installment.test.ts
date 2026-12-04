import { describe, expect, it } from "vitest";
import { buildInstallmentPlan, buildInstallmentText } from "@/lib/installment";

const start = new Date("2026-12-01T06:00:00Z");

describe("installment plan", () => {
  it("sums exactly to the balance with rounded amounts", () => {
    const p = buildInstallmentPlan(1000, 3, "weekly", start);
    expect(p.map((x) => x.amount)).toEqual([330, 330, 340]);
    expect(p.reduce((s, x) => s + x.amount, 0)).toBe(1000);
  });
  it("spaces due dates by frequency", () => {
    const p = buildInstallmentPlan(9000, 3, "monthly", start);
    expect((p[1].due.getTime() - p[0].due.getTime()) / 86_400_000).toBe(30);
  });
  it("handles small balances and invalid input", () => {
    expect(buildInstallmentPlan(0, 3, "weekly", start)).toEqual([]);
    const p = buildInstallmentPlan(25, 4, "weekly", start);
    expect(p.reduce((s, x) => s + x.amount, 0)).toBe(25);
  });
  it("writes a Bangla message", () => {
    const plan = buildInstallmentPlan(1500, 3, "weekly", start);
    const t = buildInstallmentText({ customerName: "করিম", shopName: "রহমান স্টোর", balance: 1500, plan, frequency: "weekly", bkashNumber: "01711111111" });
    expect(t).toContain("৳১,৫০০");
    expect(t).toContain("৩ কিস্তিতে");
    expect(t).toContain("বিকাশ");
  });
});
