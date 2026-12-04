import { describe, expect, it } from "vitest";
import { buildReminderText, whatsappLink } from "../src/lib/reminder";

describe("reminder", () => {
  it("includes amount, bkash and link", () => {
    const t = buildReminderText({ customerName: "করিম", shopName: "রহমান স্টোর", balance: 1250, bkashNumber: "01700000000", statementUrl: "https://x/k/abc" });
    expect(t).toContain("৳১,২৫০");
    expect(t).toContain("01700000000");
    expect(t).toContain("https://x/k/abc");
  });
  it("encodes wa.me link", () => {
    expect(whatsappLink("01712345678", "হ্যালো")).toMatch(/^https:\/\/wa\.me\/8801712345678\?text=%E0/);
  });
});
