import { describe, expect, it } from "vitest";
import { parseEntry, matchCustomers } from "../src/lib/parser";
import { parseBanglaNumber, formatTaka, toBanglaDigits } from "../src/lib/bangla";

describe("Bangla numbers", () => {
  it.each([
    ["৫০০", 500],
    ["500", 500],
    ["পাঁচশো", 500],
    ["পাঁচ শো", 500],
    ["দুই হাজার", 2000],
    ["দুই হাজার তিনশো পঞ্চাশ", 2350],
    ["দেড় হাজার", 1500],
    ["আড়াইশো", 250],
    ["এক লাখ", 100000],
    ["১,২০০", 1200],
    ["pach sho", 500],
    ["2k", 2000],
    ["৩ হাজার", 3000],
  ])("parses %s", (text, expected) => {
    expect(parseBanglaNumber(text)).toBe(expected);
  });

  it("formats taka with Bangla grouping", () => {
    expect(formatTaka(1234567)).toBe("৳১২,৩৪,৫৬৭");
    expect(formatTaka(500)).toBe("৳৫০০");
    expect(toBanglaDigits(2026)).toBe("২০২৬");
  });
});

describe("parseEntry", () => {
  it("credit with honorific", () => {
    const r = parseEntry("করিম ভাই ৫০০ টাকা বাকি নিল");
    expect(r).toMatchObject({ name: "করিম", amount: 500, type: "credit" });
    expect(r.confidence).toBe(1);
  });

  it("payment in words", () => {
    const r = parseEntry("রহিমা আপা দুই হাজার টাকা জমা দিল");
    expect(r).toMatchObject({ name: "রহিমা", amount: 2000, type: "payment" });
  });

  it("possessive name and baki shodh = payment", () => {
    const r = parseEntry("জামালের ৩০০ টাকা বাকি শোধ");
    expect(r).toMatchObject({ name: "জামাল", amount: 300, type: "payment" });
  });

  it("keeps items as note", () => {
    const r = parseEntry("সুমন ২ কেজি চাল ১৪০ টাকা বাকি");
    expect(r.name).toBe("সুমন");
    expect(r.amount).toBe(140);
    expect(r.type).toBe("credit");
    expect(r.note).toBe("২ কেজি চাল");
  });

  it("banglish typed input", () => {
    const r = parseEntry("jamal vai 300 taka baki");
    expect(r).toMatchObject({ name: "jamal", amount: 300, type: "credit" });
  });

  it("bkash payment", () => {
    const r = parseEntry("হাসান বিকাশে ১২০০ টাকা দিয়েছে");
    expect(r).toMatchObject({ name: "হাসান", amount: 1200, type: "payment" });
  });

  it("missing type lowers confidence", () => {
    const r = parseEntry("করিম ৫০০");
    expect(r.type).toBeNull();
    expect(r.confidence).toBeLessThan(1);
  });
});

describe("matchCustomers", () => {
  const customers = [
    { id: "1", name: "করিম মিয়া" },
    { id: "2", name: "রহিমা বেগম" },
    { id: "3", name: "করিমুল হক" },
  ];
  it("exact first-name match wins", () => {
    expect(matchCustomers("করিম", customers)[0].customer.id).toBe("1");
  });
  it("tolerates small spelling differences", () => {
    expect(matchCustomers("রহিম", customers)[0].customer.id).toBe("2");
  });
});

describe("unicode variants of য়", () => {
  const composed = "য়"; // য় precomposed
  const decomposed = "য়"; // য + nukta
  it.each([composed, decomposed])("ছ%sশো = 600", (y) => {
    expect(parseBanglaNumber(`ছ${y}শো`)).toBe(600);
  });
  it.each([composed, decomposed])("দি%sেছে = payment", (y) => {
    expect(parseEntry(`করিম ৩০০ টাকা দি${y}েছে`).type).toBe("payment");
  });
});

import { parseEntries } from "../src/lib/parser";
describe("parseEntries", () => {
  it("splits two entries joined by আর", () => {
    const r = parseEntries("করিম ভাই ৫০০ টাকা বাকি নিল আর রহিমা আপা ২০০ টাকা জমা দিল");
    expect(r).toHaveLength(2);
    expect(r[0]).toMatchObject({ name: "করিম", amount: 500, type: "credit" });
    expect(r[1]).toMatchObject({ name: "রহিমা", amount: 200, type: "payment" });
  });
  it("keeps one entry when only one part has an amount", () => {
    const r = parseEntries("করিম ভাই, ৫০০ টাকা বাকি");
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ name: "করিম", amount: 500 });
  });
  it("comma separated list", () => {
    expect(parseEntries("জামাল ৩০০ বাকি, সুমন ১৫০ বাকি, হাসান ১০০০ জমা")).toHaveLength(3);
  });
});
