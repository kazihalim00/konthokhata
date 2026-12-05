import { describe, expect, it } from "vitest";
import { matchCustomers, phoneticKey, phoneticScore } from "@/lib/parser";

describe("English <-> Bangla names", () => {
  it.each([
    ["Karim", "করিম"],
    ["Rahima", "রহিমা"],
    ["Jamal", "জামাল"],
    ["Hasan", "হাসান"],
    ["Hassan", "হাসান"],
    ["Shafiq", "শফিক"],
    ["Sumon", "সুমন"],
    ["Rubina", "রুবিনা"],
    ["Anwar", "আনোয়ার"],
    ["Mohammad", "মোহাম্মদ"],
    ["Yasmin", "ইয়াসমিন"],
    ["Abdur", "আব্দুর"],
    ["Mina", "মিনা"],
  ])("%s = %s", (en, bn) => {
    expect(phoneticKey(en)).toBe(phoneticKey(bn));
  });

  it("matches a Latin customer from a Bangla voice name", () => {
    const customers = [
      { id: "1", name: "Karim Mia" },
      { id: "2", name: "Rahim Uddin" },
      { id: "3", name: "Kamal" },
    ];
    const m = matchCustomers("করিম", customers);
    expect(m[0].customer.id).toBe("1");
    expect(m[0].score).toBeGreaterThanOrEqual(0.75);
  });

  it("matches a Bangla customer from a Banglish name", () => {
    const m = matchCustomers("rahima", [{ id: "a", name: "রহিমা বেগম" }, { id: "b", name: "রহিম" }]);
    expect(m[0].customer.id).toBe("a");
  });

  it("does not match different names", () => {
    expect(phoneticScore("Karim", "জামাল")).toBe(0);
    expect(phoneticScore("Kamal", "করিম")).toBeLessThan(0.75);
  });
});
