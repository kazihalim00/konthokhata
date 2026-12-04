import { describe, expect, it } from "vitest";
import { buildMonthlySummary, speakable } from "../src/lib/summary";

describe("buildMonthlySummary", () => {
  const t = (name: string, type: "credit" | "payment", amount: number, d: string) => ({
    customerId: name, customerName: name, type, amount, createdAt: new Date(d),
  });
  const txns = [
    t("করিম", "credit", 1000, "2026-11-03"),
    t("করিম", "payment", 800, "2026-11-20"),
    t("রহিমা", "credit", 500, "2026-11-05"),
    t("রহিমা", "payment", 200, "2026-10-10"),
  ];
  it("computes totals and Bangla lines", () => {
    const s = buildMonthlySummary(txns, [{ name: "করিম", balance: 200 }, { name: "রহিমা", balance: 300 }], 2026, 10);
    expect(s.creditGiven).toBe(1500);
    expect(s.collected).toBe(800);
    expect(s.prevCollected).toBe(200);
    expect(s.totalOutstanding).toBe(500);
    expect(s.topDebtor?.name).toBe("রহিমা");
    expect(s.lines[0]).toContain("নভেম্বর");
    expect(s.lines.join(" ")).toContain("৳১,৫০০");
  });
  it("speakable replaces taka sign", () => {
    expect(speakable(["পাওনা ৳১,৫০০।"])).toBe("পাওনা ১,৫০০ টাকা।");
  });
});

import { formatTimeBn } from "../src/lib/time";
describe("formatTimeBn", () => {
  it("uses Dhaka time and Bangla day periods", () => {
    expect(formatTimeBn(new Date("2026-12-04T03:05:00Z"))).toBe("সকাল ৯:০৫");
    expect(formatTimeBn(new Date("2026-12-04T16:30:00Z"))).toBe("রাত ১০:৩০");
  });
});
