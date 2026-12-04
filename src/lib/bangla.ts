// Bangla text helpers: digits, number words, formatting.

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

export function toBanglaDigits(input: string | number): string {
  return String(input).replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]);
}

export function toAsciiDigits(input: string): string {
  return input.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
}

/** Format taka amount in Bangla with Indian/Bangladeshi digit grouping: ৳১২,৩৪৫ */
export function formatTaka(amount: number, opts: { sign?: boolean; lang?: "bn" | "en" } = {}): string {
  const abs = Math.abs(Math.round(amount));
  const s = String(abs);
  let grouped: string;
  if (s.length <= 3) grouped = s;
  else {
    const last3 = s.slice(-3);
    const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
    grouped = `${rest},${last3}`;
  }
  const sign = opts.sign && amount < 0 ? "-" : "";
  return `${sign}৳${opts.lang === "en" ? grouped : toBanglaDigits(grouped)}`;
}

// Units 0..99 in Bangla words (common spoken forms + variants).
const UNITS_RAW: [string, number][] = Object.entries({
  শূন্য: 0, এক: 1, দুই: 2, দুই্: 2, দু: 2, তিন: 3, চার: 4, পাঁচ: 5, পাচ: 5, ছয়: 6, সাত: 7, আট: 8, নয়: 9, দশ: 10,
  এগারো: 11, এগার: 11, বারো: 12, বার: 12, তেরো: 13, তের: 13, চৌদ্দ: 14, পনেরো: 15, পনের: 15, ষোল: 16, ষোলো: 16, সতেরো: 17, সতের: 17, আঠারো: 18, আঠার: 18, উনিশ: 19,
  বিশ: 20, বিশ্: 20, কুড়ি: 20, একুশ: 21, বাইশ: 22, তেইশ: 23, চব্বিশ: 24, পঁচিশ: 25, পচিশ: 25, ছাব্বিশ: 26, সাতাশ: 27, আটাশ: 28, ঊনত্রিশ: 29, উনত্রিশ: 29,
  ত্রিশ: 30, তিরিশ: 30, একত্রিশ: 31, বত্রিশ: 32, তেত্রিশ: 33, চৌত্রিশ: 34, পঁয়ত্রিশ: 35, পয়ত্রিশ: 35, ছত্রিশ: 36, সাঁইত্রিশ: 37, আটত্রিশ: 38, ঊনচল্লিশ: 39, উনচল্লিশ: 39,
  চল্লিশ: 40, একচল্লিশ: 41, বিয়াল্লিশ: 42, তেতাল্লিশ: 43, চুয়াল্লিশ: 44, পঁয়তাল্লিশ: 45, পয়তাল্লিশ: 45, ছেচল্লিশ: 46, সাতচল্লিশ: 47, আটচল্লিশ: 48, ঊনপঞ্চাশ: 49, উনপঞ্চাশ: 49,
  পঞ্চাশ: 50, একান্ন: 51, বায়ান্ন: 52, তিপ্পান্ন: 53, চুয়ান্ন: 54, পঞ্চান্ন: 55, ছাপ্পান্ন: 56, সাতান্ন: 57, আটান্ন: 58, ঊনষাট: 59, উনষাট: 59,
  ষাট: 60, একষট্টি: 61, বাষট্টি: 62, তেষট্টি: 63, চৌষট্টি: 64, পঁয়ষট্টি: 65, ছেষট্টি: 66, সাতষট্টি: 67, আটষট্টি: 68, ঊনসত্তর: 69, উনসত্তর: 69,
  সত্তর: 70, একাত্তর: 71, বাহাত্তর: 72, তিয়াত্তর: 73, চুয়াত্তর: 74, পঁচাত্তর: 75, পচাত্তর: 75, ছিয়াত্তর: 76, সাতাত্তর: 77, আটাত্তর: 78, ঊনআশি: 79, উনআশি: 79,
  আশি: 80, একাশি: 81, বিরাশি: 82, তিরাশি: 83, চুরাশি: 84, পঁচাশি: 85, ছিয়াশি: 86, সাতাশি: 87, আটাশি: 88, ঊননব্বই: 89, উননব্বই: 89,
  নব্বই: 90, একানব্বই: 91, বিরানব্বই: 92, তিরানব্বই: 93, চুরানব্বই: 94, পঁচানব্বই: 95, ছিয়ানব্বই: 96, সাতানব্বই: 97, আটানব্বই: 98, নিরানব্বই: 99,
  // half/fractions often spoken with hundreds/thousands
  দেড়: 1.5, আড়াই: 2.5,
}).concat([["ছয়", 6], ["নয়", 9], ["দেড়", 1.5], ["আড়াই", 2.5]]);
const nfc = (s: string) => s.normalize("NFC");
const UNITS: Record<string, number> = Object.fromEntries(UNITS_RAW.map(([k, v]) => [nfc(k), v]));

const MULTIPLIERS: Record<string, number> = {
  শ: 100, শো: 100, শত: 100, "শ'": 100, হাজার: 1000, লাখ: 100000, লক্ষ: 100000,
};

/** Romanized (Banglish) number words, for typed input like "pach sho" */
const ROMAN_UNITS: Record<string, number> = {
  ek: 1, dui: 2, tin: 3, char: 4, pach: 5, panch: 5, choy: 6, chhoy: 6, sat: 7, aat: 8, at: 8, noy: 9, dosh: 10, bish: 20, tirish: 30, chollish: 40, ponchash: 50, panchash: 50, shat: 60, sottor: 70, ashi: 80, nobboi: 90, der: 1.5, arai: 2.5,
};
const ROMAN_MULT: Record<string, number> = { sho: 100, shoto: 100, hajar: 1000, hazar: 1000, lakh: 100000 };

export function normalizeBangla(text: string): string {
  return toAsciiDigits(text.normalize("NFC"))
    .replace(/(\d),(?=\d)/g, "$1")
    .replace(/[।,!?;:"“”'‘’()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Split a token like "পাঁচশো" or "দুইহাজার" into [unit, multiplier] if glued.
function splitGlued(token: string): string[] {
  for (const m of Object.keys(MULTIPLIERS).sort((a, b) => b.length - a.length)) {
    if (token.length > m.length && token.endsWith(m)) {
      const head = token.slice(0, -m.length);
      if (head in UNITS) return [head, m];
    }
  }
  return [token];
}

export interface NumberSpan {
  value: number;
  start: number; // token index
  end: number; // exclusive token index
}

/**
 * Find numbers in a token list. Handles digits ("৫০০", "500"), Bangla words
 * ("পাঁচশো", "দুই হাজার তিনশো পঞ্চাশ", "দেড় হাজার") and Banglish ("pach sho").
 */
export function findNumbers(tokens: string[]): NumberSpan[] {
  const spans: NumberSpan[] = [];
  let i = 0;
  while (i < tokens.length) {
    const t = tokens[i];
    const digitMatch = t.match(/^(\d+(?:\.\d+)?)(k|টাকা|tk|taka)?$/i);
    if (digitMatch) {
      let value = parseFloat(digitMatch[1]);
      if (digitMatch[2]?.toLowerCase() === "k") value *= 1000;
      let end = i + 1;
      // "5 হাজার" / "2 sho"
      const next = tokens[end];
      if (next && (MULTIPLIERS[next] || ROMAN_MULT[next.toLowerCase()])) {
        value *= MULTIPLIERS[next] ?? ROMAN_MULT[next.toLowerCase()];
        end++;
      }
      spans.push({ value, start: i, end });
      i = end;
      continue;
    }
    // word numbers
    let j = i;
    let total = 0;
    let current = 0;
    let consumed = false;
    const parts: string[] = [];
    while (j < tokens.length) {
      const pieces = splitGlued(tokens[j]);
      let ok = true;
      for (const p of pieces) {
        const lower = p.toLowerCase();
        if (p in UNITS || lower in ROMAN_UNITS) {
          current += UNITS[p] ?? ROMAN_UNITS[lower];
          parts.push(p);
        } else if (p in MULTIPLIERS || lower in ROMAN_MULT) {
          const m = MULTIPLIERS[p] ?? ROMAN_MULT[lower];
          if (current === 0) current = 1;
          if (m >= 1000) {
            total += current * m;
            current = 0;
          } else {
            current *= m;
          }
          parts.push(p);
        } else {
          ok = false;
          break;
        }
      }
      if (!ok) break;
      consumed = true;
      j++;
    }
    if (consumed) {
      const value = total + current;
      // Ignore a lone small word like "এক" used as article ("এক কেজি") only when followed by nothing numeric? keep simple: accept.
      spans.push({ value, start: i, end: j });
      i = j;
    } else {
      i++;
    }
  }
  return spans;
}

/** Parse a whole string as a number if possible (used by tests/UI). */
export function parseBanglaNumber(text: string): number | null {
  const tokens = normalizeBangla(text).split(" ").filter(Boolean);
  const spans = findNumbers(tokens);
  if (spans.length === 0) return null;
  return spans[0].value;
}

export function relativeDaysBn(days: number, lang: "bn" | "en" = "bn"): string {
  const months = Math.floor(days / 30);
  if (lang === "en") {
    if (days <= 0) return "today";
    if (days === 1) return "yesterday";
    if (days < 30) return `${days} days ago`;
    return months === 1 ? "1 month ago" : `${months} months ago`;
  }
  if (days <= 0) return "আজ";
  if (days === 1) return "গতকাল";
  if (days < 30) return `${toBanglaDigits(days)} দিন আগে`;
  return `${toBanglaDigits(months)} মাস আগে`;
}

export function formatDateBn(d: Date): string {
  const months = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
  return `${toBanglaDigits(d.getDate())} ${months[d.getMonth()]} ${toBanglaDigits(d.getFullYear())}`;
}

export const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const MONTHS_BN = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
