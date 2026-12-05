import { describe, expect, it } from "vitest";
import { claimNote, isClaimMethod, needsTrxId, normalizeTrxId } from "@/lib/claim";

describe("payment claims", () => {
  it("normalises transaction IDs", () => {
    expect(normalizeTrxId("9a7b 3c2d1e")).toBe("9A7B3C2D1E");
    expect(normalizeTrxId("TrxID: BKX-42-91ZQ7")).toBe("BKX4291ZQ7");
    expect(normalizeTrxId("৭৩৪৫৬৭৮৯")).toBe("73456789");
    expect(normalizeTrxId("abc")).toBeNull();
    expect(normalizeTrxId("not a trx id!!")).toBeNull();
    expect(normalizeTrxId("")).toBeNull();
  });
  it("knows which methods need a TrxID", () => {
    expect(needsTrxId("bkash")).toBe(true);
    expect(needsTrxId("cash")).toBe(false);
    expect(isClaimMethod("nagad")).toBe(true);
    expect(isClaimMethod("paypal")).toBe(false);
  });
  it("writes a clear ledger note", () => {
    expect(claimNote("bkash", "9A7B3C2D1E")).toBe("বিকাশ · TrxID 9A7B3C2D1E · কাস্টমার জানিয়েছেন");
    expect(claimNote("cash", null)).toBe("হাতে নগদ · কাস্টমার জানিয়েছেন");
  });
});
