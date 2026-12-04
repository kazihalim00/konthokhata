import { describe, expect, it } from "vitest";
import { assessRisk, computeBalance, type Txn } from "../src/lib/risk";

const now = new Date("2026-12-01T10:00:00Z");
const daysAgo = (d: number) => new Date(now.getTime() - d * 86_400_000);

describe("assessRisk", () => {
  it("good payer is safe", () => {
    const txns: Txn[] = [
      { type: "credit", amount: 500, createdAt: daysAgo(60) },
      { type: "payment", amount: 500, createdAt: daysAgo(55) },
      { type: "credit", amount: 800, createdAt: daysAgo(30) },
      { type: "payment", amount: 800, createdAt: daysAgo(24) },
      { type: "credit", amount: 300, createdAt: daysAgo(3) },
    ];
    const r = assessRisk(txns, now);
    expect(r.level).toBe("safe");
    expect(r.balance).toBe(300);
    expect(r.avgRepayDays).toBeCloseTo(5.5);
  });

  it("old unpaid baki with no payments is risky", () => {
    const txns: Txn[] = [
      { type: "credit", amount: 2000, createdAt: daysAgo(120) },
      { type: "credit", amount: 1500, createdAt: daysAgo(80) },
      { type: "credit", amount: 700, createdAt: daysAgo(10) },
    ];
    const r = assessRisk(txns, now);
    expect(r.level).toBe("risky");
    expect(r.reasons.join(" ")).toContain("১২০");
  });

  it("single entry is treated as new customer", () => {
    expect(assessRisk([{ type: "credit", amount: 200, createdAt: daysAgo(1) }], now).level).toBe("new");
  });

  it("balance math", () => {
    expect(computeBalance([
      { type: "credit", amount: 100, createdAt: now },
      { type: "payment", amount: 40, createdAt: now },
    ])).toBe(60);
  });
});
