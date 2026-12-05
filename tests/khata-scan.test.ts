import { describe, expect, it } from "vitest";
import { normalizeScan } from "@/lib/khata-scan";

describe("normalizeScan", () => {
  it("keeps good rows and cleans values", () => {
    const rows = normalizeScan({
      rows: [
        { name: "  করিম   মিয়া ", amount: 850, type: "credit", note: "চাল, ডাল" },
        { name: "রহিমা বেগম", amount: "৬০০", type: "payment" },
        { name: "সালমা", amount: "1,550", type: "weird" },
      ],
    });
    expect(rows).toEqual([
      { name: "করিম মিয়া", amount: 850, type: "credit", note: "চাল, ডাল" },
      { name: "রহিমা বেগম", amount: 600, type: "payment", note: null },
      { name: "সালমা", amount: 1550, type: "credit", note: null },
    ]);
  });
  it("drops rows without a name or a positive amount", () => {
    expect(normalizeScan({ rows: [{ name: "", amount: 5 }, { name: "x", amount: 0 }, { name: "y", amount: "abc" }, null] })).toEqual([]);
  });
  it("survives garbage from the model", () => {
    expect(normalizeScan(null)).toEqual([]);
    expect(normalizeScan("not json")).toEqual([]);
    expect(normalizeScan({ rows: "nope" })).toEqual([]);
  });
  it("caps the number of rows", () => {
    const many = Array.from({ length: 150 }, (_, i) => ({ name: `n${i}`, amount: 10, type: "credit" }));
    expect(normalizeScan({ rows: many })).toHaveLength(100);
  });
});

import { buildScanPrompt, SCAN_PROMPT } from "@/lib/khata-scan";
describe("buildScanPrompt", () => {
  it("lists known customers so handwriting snaps to real names", () => {
    const p = buildScanPrompt(["করিম মিয়া", "রহিমা \"বেগম\""]);
    expect(p).toContain("করিম মিয়া");
    expect(p).toContain("রহিমা  বেগম");
    expect(p).not.toContain("\"বেগম");
    expect(buildScanPrompt([])).toBe(SCAN_PROMPT);
  });
});
