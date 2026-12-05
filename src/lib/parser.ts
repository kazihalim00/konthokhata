// Rule-based parser for spoken/typed Bangla ledger entries.
// Works fully offline; no AI key needed. Examples:
//   "করিম ভাই ৫০০ টাকা বাকি নিল"      -> credit 500 to "করিম"
//   "রহিমা আপা দুই হাজার টাকা জমা দিল" -> payment 2000 from "রহিমা"
//   "jamal 300 baki"                   -> credit 300 to "jamal"
import { findNumbers, normalizeBangla, toBanglaDigits } from "./bangla";

const nfcList = (words: string[]) => [...new Set(words.map((w) => w.normalize("NFC")))];

export type EntryType = "credit" | "payment";

export interface ParsedEntry {
  name: string | null;
  amount: number | null;
  type: EntryType | null;
  note: string | null;
  confidence: number; // 0..1
  raw: string;
}

// Keywords meaning the customer took goods on credit (shop gives baki)
const CREDIT_WORDS = nfcList([
  "বাকি", "বাকী", "ধার", "বাকিতে", "নিল", "নিলো", "নিয়েছে", "নিয়েছে", "নিছে", "নিয়েছেন", "নিয়েছেন", "নিলেন", "লিখো", "লেখো", "লিখে", "উধার",
  "baki", "baaki", "dhar", "nilo", "nise", "niyeche", "credit", "due", "udhar",
]);
// Keywords meaning the customer paid back
const PAYMENT_WORDS = nfcList([
  "জমা", "দিল", "দিলো", "দিয়েছে", "দিয়েছে", "দিছে", "দিয়েছেন", "দিয়েছেন", "দিলেন", "শোধ", "পরিশোধ", "ফেরত", "আদায়", "আদায়", "পেলাম", "পাইছি", "পেয়েছি", "পেয়েছি", "বিকাশে", "নগদে",
  "joma", "jama", "dilo", "dise", "diyeche", "shodh", "paid", "payment", "pay", "ferot",
]);

// Honorifics / fillers removed from the name but kept for display matching
const HONORIFICS = new Set(nfcList([
  "ভাই", "ভাইয়া", "ভাইয়া", "আপা", "আপু", "ভাবী", "ভাবি", "চাচা", "চাচী", "চাচি", "মামা", "মামী", "খালা", "খালু", "ফুপু", "দাদা", "দাদী", "নানা", "সাহেব", "সাব", "মিয়া", "মিয়া", "বাবু", "দিদি", "কাকা", "কাকু", "মাসি", "জি", "সাহেবা", "বেগম",
  "bhai", "vai", "apa", "apu", "vabi", "bhabi", "chacha", "mama", "khala", "saheb", "sir", "da", "dada", "didi",
]));

const STOP_WORDS = new Set(nfcList([
  "টাকা", "টাকার", "টাকায়", "টাকায়", "tk", "taka", "৳", "এর", "কে", "কাছে", "থেকে", "আজ", "আজকে", "গতকাল", "কাল", "এখন", "মোট", "আরো", "আরও", "মাত্র", "হিসাবে", "খাতায়", "খাতায়", "এ", "ও", "আর", "তার", "উনার", "ওনার", "সে",
  "er", "ke", "theke", "aaj", "aj", "kal", "ar", "more", "the", "from", "to", "of",
]));

const POSSESSIVE_SUFFIXES = ["ের", "এর", "র", "কে", "দের", "'s", "er"];

function stripSuffix(word: string): string {
  for (const s of POSSESSIVE_SUFFIXES) {
    if (word.length > s.length + 1 && word.endsWith(s)) {
      // Only strip "র" for Bangla words ending in a vowel sign (e.g. করিমের -> করিম , রহিমার -> রহিমা)
      return word.slice(0, -s.length);
    }
  }
  return word;
}

function matchesAny(token: string, words: string[]): boolean {
  const t = token.toLowerCase();
  const isLatin = /^[a-z]+$/.test(t);
  // Bangla words inflect (বাকিতে, জমাও), so allow prefix match; Latin words must match exactly ("jamal" is not "jama").
  return words.some((w) => t === w || (!isLatin && w.length >= 2 && t.startsWith(w)));
}

/** Item words: things like "চাল", "তেল" that describe what was bought; we keep them as a note. */
const ITEM_HINTS = new Set(nfcList(["চাল", "ডাল", "তেল", "চিনি", "আটা", "লবণ", "পেঁয়াজ", "পেঁয়াজ", "আলু", "সাবান", "ডিম", "দুধ", "চা", "বিস্কুট", "ওষুধ", "ঔষধ", "মাছ", "মুরগি", "সবজি", "কেজি", "লিটার", "প্যাকেট", "বাজার", "মাল", "জিনিস", "সদাই"]));

const QUANTITY_UNITS = new Set(nfcList(["কেজি", "কেজির", "গ্রাম", "লিটার", "প্যাকেট", "পিস", "টা", "টি", "ডজন", "হালি", "বস্তা", "বোতল", "কার্টন", "kg", "litre", "liter", "packet", "pcs", "piece"]));

export function parseEntry(input: string): ParsedEntry {
  const raw = input;
  const text = normalizeBangla(input);
  const tokens = text.split(" ").filter(Boolean);

  // 1) amount. A number followed by a unit ("২ কেজি", "3 packet") is a quantity, not money.
  const allNumbers = findNumbers(tokens);
  const quantityIdx = new Set<number>();
  const numbers = allNumbers.filter((n) => {
    const isQty = QUANTITY_UNITS.has(tokens[n.end] ?? "") && !/^(টাকা|tk|taka|৳)/i.test(tokens[n.end] ?? "");
    if (isQty) for (let k = n.start; k < n.end; k++) quantityIdx.add(k);
    return !isQty;
  });
  // prefer the number followed by টাকা, else the largest
  let chosen = numbers.find((n) => /^(টাকা|tk|taka|৳)/i.test(tokens[n.end] ?? "")) ?? null;
  if (!chosen && numbers.length) chosen = [...numbers].sort((a, b) => b.value - a.value)[0];
  const amount = chosen ? Math.round(chosen.value) : null;

  // 2) type
  let creditScore = 0;
  let paymentScore = 0;
  tokens.forEach((t) => {
    if (matchesAny(t, CREDIT_WORDS)) creditScore++;
    if (matchesAny(t, PAYMENT_WORDS)) paymentScore++;
  });
  // "বাকি শোধ" / "বাকি দিল" means paying back the baki -> payment wins when both present
  let type: EntryType | null = null;
  if (paymentScore > 0 && creditScore > 0) {
    const hasStrongPay = tokens.some((t) => matchesAny(t, nfcList(["জমা", "শোধ", "পরিশোধ", "ফেরত", "joma", "jama", "shodh", "paid"])));
    const hasTake = tokens.some((t) => matchesAny(t, nfcList(["নিল", "নিলো", "নিয়েছে", "নিয়েছে", "নিছে", "নিলেন", "nilo", "nise"])));
    if (hasStrongPay) type = "payment";
    else if (hasTake) type = "credit";
    else type = tokens.some((t) => matchesAny(t, nfcList(["দিল", "দিলো", "দিয়েছে", "দিয়েছে", "দিছে", "দিলেন", "dilo", "dise"]))) ? "payment" : "credit";
  } else if (paymentScore > 0) type = "payment";
  else if (creditScore > 0) type = "credit";

  // 3) name: tokens before the amount (or before first keyword), excluding numbers/stop/keywords
  const numberIdx = new Set<number>();
  numbers.forEach((n) => {
    for (let k = n.start; k < n.end; k++) numberIdx.add(k);
  });
  const firstStop = (() => {
    const candidates: number[] = [];
    if (chosen) candidates.push(chosen.start);
    tokens.forEach((t, idx) => {
      if (matchesAny(t, CREDIT_WORDS) || matchesAny(t, PAYMENT_WORDS)) candidates.push(idx);
    });
    return candidates.length ? Math.min(...candidates) : tokens.length;
  })();

  const nameTokens: string[] = [];
  const noteTokens: string[] = [];
  tokens.forEach((t, idx) => {
    if (quantityIdx.has(idx)) {
      noteTokens.push(t);
      return;
    }
    if (numberIdx.has(idx)) return;
    const lower = t.toLowerCase();
    if (STOP_WORDS.has(lower) || STOP_WORDS.has(t)) return;
    if (matchesAny(t, CREDIT_WORDS) || matchesAny(t, PAYMENT_WORDS)) return;
    if (ITEM_HINTS.has(t)) {
      noteTokens.push(t);
      return;
    }
    if (HONORIFICS.has(lower) || HONORIFICS.has(t)) return;
    if (idx < firstStop) nameTokens.push(stripSuffix(t));
    else if (idx > (chosen?.end ?? firstStop)) noteTokens.push(t);
  });

  const name = nameTokens.length ? nameTokens.slice(0, 3).join(" ") : null;
  const note = noteTokens.length ? toBanglaDigits(noteTokens.join(" ")) : null;

  let confidence = 0;
  if (amount) confidence += 0.4;
  if (type) confidence += 0.3;
  if (name) confidence += 0.3;

  return { name, amount, type, note, confidence: Math.round(confidence * 100) / 100, raw };
}

// ---------- fuzzy customer matching ----------

export function normalizeName(name: string): string {
  return normalizeBangla(name)
    .toLowerCase()
    .split(" ")
    .filter((w) => !HONORIFICS.has(w))
    .join(" ")
    .replace(/[়্‌‍]/g, "") // nukta, hasanta, ZWNJ, ZWJ
    .replace(/য়/g, "য়")
    .trim();
}

// ---------- English <-> Bangla name matching ----------
// "Karim" typed in English and "করিম" spoken in Bangla must be the same customer.
// Both are reduced to a consonant skeleton ("krm"); vowels and y/w glides are
// dropped because Bangla's inherent vowel and English spellings vary too much.

const BN_CONS: Record<string, string> = {
  "ক": "k",
  "খ": "k",
  "গ": "g",
  "ঘ": "g",
  "ঙ": "n",
  "চ": "c",
  "ছ": "c",
  "জ": "j",
  "ঝ": "j",
  "ঞ": "n",
  "ট": "t",
  "ঠ": "t",
  "ড": "d",
  "ঢ": "d",
  "ণ": "n",
  "ত": "t",
  "থ": "t",
  "দ": "d",
  "ধ": "d",
  "ন": "n",
  "প": "p",
  "ফ": "f",
  "ব": "b",
  "ভ": "b",
  "ম": "m",
  "য": "j",
  "র": "r",
  "ল": "l",
  "শ": "s",
  "ষ": "s",
  "স": "s",
  "হ": "h",
  "ড়": "r",
  "ঢ়": "r",
  "য়": "",
  "ৎ": "t",
  "ং": "n",
  "ঃ": "",
  "ঁ": "",
};
const LATIN_DIGRAPHS: Record<string, string> = { sh: "s", ch: "c", kh: "k", gh: "g", th: "t", dh: "d", ph: "f", bh: "b", jh: "j" };

function latinSkeleton(w: string): string {
  return w
    .replace(/[^a-z]/g, "")
    .replace(/sh|ch|kh|gh|th|dh|ph|bh|jh/g, (m) => LATIN_DIGRAPHS[m])
    .replace(/ck|q/g, "k")
    .replace(/z/g, "j")
    .replace(/v/g, "b")
    .replace(/x/g, "ks")
    .replace(/[aeiouyw]/g, "");
}

/** Consonant skeleton of one word, script-independent: "Karim" / "করিম" -> "krm". */
export function phoneticKey(word: string): string {
  const w = word.normalize("NFC").toLowerCase();
  let out = "";
  if (/[a-z]/.test(w)) {
    out = latinSkeleton(w);
  } else {
    for (const ch of w.normalize("NFC")) {
      // য় may arrive decomposed (য + ়); treat it as a glide
      if (ch === "\u09BC") {
        // nukta: য+় = য় (glide), ড+় = ড়, ঢ+় = ঢ়
        if (out.endsWith("j")) out = out.slice(0, -1);
        else if (out.endsWith("d")) out = out.slice(0, -1) + "r";
        continue;
      }
      out += BN_CONS[ch] ?? "";
    }
  }
  // collapse doubled letters (Hassan, মোহাম্মদ)
  return out.replace(/(.)\1+/g, "$1");
}

function phoneticWords(name: string): string[] {
  return normalizeBangla(name)
    .toLowerCase()
    .split(" ")
    .filter((w) => w && !HONORIFICS.has(w))
    .map(phoneticKey)
    .filter((k) => k.length > 0);
}

/** 0..1 similarity of two names across scripts (Karim Mia ~ করিম মিয়া). */
export function phoneticScore(a: string, b: string): number {
  const qa = phoneticWords(a);
  const qb = phoneticWords(b);
  if (!qa.length || !qb.length) return 0;
  const fa = qa.join(" ");
  const fb = qb.join(" ");
  if (fa === fb && fa.replace(/ /g, "").length >= 2) return 0.88;
  // the spoken name is usually just the first name
  if (qa[0].length >= 2 && qb.includes(qa[0])) return qa.length === 1 ? 0.82 : 0.78;
  if (qb[0].length >= 2 && qa.includes(qb[0])) return 0.78;
  const d = levenshtein(qa[0], qb[0]);
  if (qa[0].length >= 3 && d === 1) return 0.68;
  return 0;
}

export function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  const prev = new Array(n + 1).fill(0).map((_, i) => i);
  for (let i = 1; i <= m; i++) {
    let last = prev[0];
    prev[0] = i;
    for (let j = 1; j <= n; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, last + (a[i - 1] === b[j - 1] ? 0 : 1));
      last = tmp;
    }
  }
  return prev[n];
}

export interface NamedCustomer {
  id: string;
  name: string;
}

/** Returns best matches sorted by score (1 = exact). */
export function matchCustomers<T extends NamedCustomer>(query: string, customers: T[], limit = 3): { customer: T; score: number }[] {
  const q = normalizeName(query);
  if (!q) return [];
  return customers
    .map((c) => {
      const n = normalizeName(c.name);
      let score: number;
      if (n === q) score = 1;
      else if (n.split(" ").includes(q) || n.startsWith(q)) score = 0.9;
      else if (n.includes(q) || q.includes(n)) score = 0.8;
      else {
        const first = n.split(" ")[0];
        const d = Math.min(levenshtein(q, n), levenshtein(q, first));
        score = 1 - d / Math.max(q.length, first.length, 1);
      }
      score = Math.max(score, phoneticScore(query, c.name));
      return { customer: c, score };
    })
    .filter((r) => r.score >= 0.6)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

// ---------- several entries in one sentence ----------

const SPLIT_RE = /\s*(?:,|।|;|\n|\s(?:আর|এবং|আবার|তারপর|and|ar|aar)\s)\s*/i;

/**
 * "করিম ৫০০ বাকি আর রহিমা ২০০ জমা দিল" -> two entries.
 * Only splits when every part has its own amount; otherwise returns one entry.
 */
export function parseEntries(input: string): ParsedEntry[] {
  const parts = input.normalize("NFC").split(SPLIT_RE).map((p) => p.trim()).filter(Boolean);
  if (parts.length > 1) {
    const parsed = parts.map((p) => parseEntry(p));
    const withAmount = parsed.filter((p) => p.amount);
    if (withAmount.length > 1 && withAmount.length === parsed.filter((p) => p.name || p.amount).length) {
      // a part like "জমা দিল" without its own type inherits nothing: keep it explicit for the user to check
      return withAmount.slice(0, 5);
    }
  }
  return [parseEntry(input)];
}
