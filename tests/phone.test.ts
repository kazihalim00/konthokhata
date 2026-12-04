import { describe, expect, it } from "vitest";
import { normalizeBdPhone, toWhatsAppNumber } from "../src/lib/phone";

describe("phone", () => {
  it.each([
    ["01712345678", "01712345678"],
    ["+8801712345678", "01712345678"],
    ["০১৭১২-৩৪৫৬৭৮", "01712345678"],
    ["8801912345678", "01912345678"],
    ["0171234567", null],
    ["01212345678", null],
  ])("%s", (input, expected) => expect(normalizeBdPhone(input)).toBe(expected));
  it("wa number", () => expect(toWhatsAppNumber("01712345678")).toBe("8801712345678"));
});
