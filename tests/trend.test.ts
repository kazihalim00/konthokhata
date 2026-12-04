import { describe, expect, it } from "vitest";
import { buildDailyTrend } from "@/lib/trend";

describe("daily trend", () => {
  const now = new Date("2026-12-04T10:00:00Z"); // 4 PM Dhaka
  it("buckets by Dhaka day, oldest first", () => {
    const t = buildDailyTrend(
      [
        { type: "credit", amount: 500, createdAt: new Date("2026-12-03T19:00:00Z") }, // 1 AM Dec 4 Dhaka
        { type: "payment", amount: 200, createdAt: new Date("2026-12-03T10:00:00Z") },
        { type: "credit", amount: 999, createdAt: new Date("2026-11-01T10:00:00Z") }, // outside window
      ],
      now,
      14,
    );
    expect(t).toHaveLength(14);
    expect(t[13]).toMatchObject({ key: "2026-12-04", credit: 500, payment: 0 });
    expect(t[12]).toMatchObject({ key: "2026-12-03", credit: 0, payment: 200 });
    expect(t.reduce((s, d) => s + d.credit, 0)).toBe(500);
  });
});
