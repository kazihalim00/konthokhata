import { describe, expect, it } from "vitest";
import { answerQuestion, detectQuestion, type AskData } from "@/lib/ask";

const now = new Date("2026-12-05T08:00:00Z");
const data: AskData = {
  customers: [
    { id: "k", name: "করিম মিয়া", balance: 1200, lastPaymentAt: new Date("2026-11-30T08:00:00Z") },
    { id: "r", name: "রহিমা আপা", balance: 3500, lastPaymentAt: null },
    { id: "j", name: "Jamal", balance: -200, lastPaymentAt: new Date("2026-12-05T06:00:00Z") },
    { id: "s", name: "সুমন", balance: 0, lastPaymentAt: null },
  ],
  totalDue: 4700,
  customersWithDue: 2,
  today: { collected: 1500, credit: 800 },
  yesterday: { collected: 0, credit: 300 },
  month: { collected: 9000, credit: 12000 },
};

describe("detectQuestion", () => {
  it("leaves entries with an amount alone", () => {
    expect(detectQuestion("করিম ভাই ৫০০ টাকা বাকি নিল")).toBeNull();
    expect(detectQuestion("রহিমা দেড় হাজার টাকা জমা দিল")).toBeNull();
    expect(detectQuestion("karim 300 baki")).toBeNull();
  });
  it("finds the customer in a due question", () => {
    expect(detectQuestion("করিমের কত বাকি?")).toMatchObject({ kind: "customer", name: "করিম" });
    expect(detectQuestion("রহিমা আপার কাছে কত টাকা পাবো")).toMatchObject({ kind: "customer" });
    expect(detectQuestion("karim er koto baki")).toMatchObject({ kind: "customer", name: "karim" });
    expect(detectQuestion("How much does Jamal owe?")).toMatchObject({ kind: "customer", name: "jamal" });
  });
  it("understands period, top and total questions", () => {
    expect(detectQuestion("আজ কত আদায় হলো?")).toMatchObject({ kind: "today", focus: "collected" });
    expect(detectQuestion("আজকে কত বাকি দিলাম")).toMatchObject({ kind: "today", focus: "credit" });
    expect(detectQuestion("গতকাল কত জমা হয়েছে?")).toMatchObject({ kind: "yesterday" });
    expect(detectQuestion("এই মাসে কত টাকা উঠলো")).toMatchObject({ kind: "month", focus: "collected" });
    expect(detectQuestion("সবচেয়ে বেশি বাকি কার?")).toMatchObject({ kind: "top" });
    expect(detectQuestion("মোট বাকি কত?")).toMatchObject({ kind: "total" });
    expect(detectQuestion("who owes the most?")).toMatchObject({ kind: "top" });
  });
});

describe("answerQuestion", () => {
  const ask = (t: string, lang: "bn" | "en" = "bn") => answerQuestion(detectQuestion(t)!, data, lang, now);
  it("answers a customer's due with the last payment", () => {
    const a = ask("করিমের কত বাকি?");
    expect(a.customerId).toBe("k");
    expect(a.text).toBe("করিম মিয়া-এর কাছে মোট ১,২০০ টাকা বাকি। শেষ টাকা দিয়েছেন ৫ দিন আগে।");
  });
  it("matches English names to Bangla customers and handles advance", () => {
    expect(ask("karim er koto baki").customerId).toBe("k");
    expect(ask("জামালের কত বাকি?").text).toContain("আগাম জমা");
    expect(ask("রহিমার কত বাকি").text).toContain("এখনো কোনো টাকা জমা দেননি");
  });
  it("says when nobody matches", () => {
    expect(ask("হাবিবের কত বাকি?").text).toContain("পেলাম না");
  });
  it("answers totals in Bangla and English", () => {
    expect(ask("আজ কত আদায় হলো?").text).toBe("আজ আদায় হয়েছে ১,৫০০ টাকা।");
    expect(ask("সবচেয়ে বেশি বাকি কার?").text).toBe("সবচেয়ে বেশি বাকি: রহিমা আপা ৩,৫০০ টাকা, করিম মিয়া ১,২০০ টাকা।");
    expect(ask("মোট বাকি কত?").text).toBe("মোট বাকি ৪,৭০০ টাকা, ২ জন কাস্টমারের কাছে।");
    expect(ask("what is the total due?", "en").text).toBe("Total due is 4,700 taka, from 2 customers.");
  });
});
