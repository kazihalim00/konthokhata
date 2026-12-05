// Voice questions about the ledger: "করিমের কত বাকি?", "আজ কত আদায় হলো?",
// "সবচেয়ে বেশি বাকি কার?". Pure logic (no DB), so it is unit tested and the
// browser can tell a question from a new entry before calling the server.
import { findNumbers, formatTaka, normalizeBangla, relativeDaysBn, toBanglaDigits } from "./bangla";
import { matchCustomers, normalizeName } from "./parser";

export type AskKind = "customer" | "today" | "yesterday" | "month" | "top" | "total" | "unknown";

export interface Question {
  kind: AskKind;
  /** spoken name for kind "customer" */
  name: string | null;
  focus: "collected" | "credit" | "both";
}

const nfcSet = (words: string[]) => new Set(words.map((w) => w.normalize("NFC").toLowerCase()));

const QUESTION_WORDS = nfcSet([
  "কত", "কতো", "কতটা", "কত্ত", "কবে", "কার", "কারা", "কাদের", "কোন", "কোনো", "কী", "কি", "কিনা", "নাকি", "কে",
  "koto", "kto", "kobe", "kar", "kara", "kader", "ki", "kon",
  "how", "what", "who", "when", "much", "which",
]);
const TODAY = nfcSet(["আজ", "আজকে", "আজকের", "aaj", "aj", "ajke", "today"]);
const YESTERDAY = nfcSet(["গতকাল", "গতকালকে", "গতকালের", "kalke", "gotokal", "yesterday"]);
const MONTH = nfcSet(["মাস", "মাসে", "মাসের", "মাসটায়", "mas", "mase", "month"]);
const COLLECT = nfcSet(["আদায়", "আদায়", "জমা", "পেলাম", "পাইছি", "পেয়েছি", "পেয়েছি", "উঠল", "উঠলো", "উঠেছে", "উঠছে", "ক্যাশ", "collect", "collected", "collection", "joma", "jama", "paid", "payment", "got"]);
const CREDIT = nfcSet(["বাকি", "বাকী", "ধার", "দিলাম", "গেল", "গেলো", "গেছে", "baki", "dhar", "credit", "gave"]);
const TOP = nfcSet(["সবচেয়ে", "সবচেয়ে", "সবথেকে", "সবচাইতে", "বেশি", "বেশী", "টপ", "বড়", "top", "most", "biggest", "highest", "beshi"]);
const TOTAL = nfcSet(["মোট", "সব", "সবার", "সবমিলিয়ে", "সবমিলে", "বাজারে", "টোটাল", "total", "all", "everyone", "mot", "sobar"]);

/** Words that carry the question, never part of a customer's name. */
const FILLER = nfcSet([
  "টাকা", "টাকার", "বাকি", "বাকী", "পাওনা", "পাবো", "পাব", "পাই", "পাবেন", "আছে", "আছেন", "রইল", "রয়েছে", "রয়েছে", "হলো", "হল", "হয়েছে", "হয়েছে", "হইছে",
  "দিবে", "দেবে", "দিবেন", "দেবেন", "দিল", "দিলো", "দিয়েছে", "দিয়েছে", "দিছে", "দিয়েছেন", "দিয়েছেন", "দিলেন", "এখন", "এখনো", "এখনও", "আর", "শেষ", "শেষবার", "বার", "লাস্ট",
  "তার", "উনার", "ওনার", "এর", "কাছে", "থেকে", "নাম", "নামে", "খাতায়", "খাতায়", "হিসাব", "হিসেব", "বলো", "বলুন", "বল", "তো", "জানাও", "দেখাও", "এই", "ওই", "এ", "ও", "মোট",
  "taka", "tk", "baki", "ache", "ase", "pabo", "pawna", "dibe", "dilo", "dise", "er", "ke", "kache", "theke", "ekhon", "last", "shesh",
  "does", "do", "did", "is", "are", "the", "have", "has", "me", "owe", "owes", "due", "of", "to", "from", "pay", "paid", "for", "much", "money", "balance",
  ...QUESTION_WORDS, ...TODAY, ...YESTERDAY, ...MONTH, ...COLLECT, ...CREDIT, ...TOP, ...TOTAL,
]);

const SUFFIXES = ["দের", "ের", "এর", "য়ের", "য়ের", "র", "কে", "'s", "er"];

function stripSuffix(word: string): string {
  for (const s of SUFFIXES) if (word.length > s.length + 1 && word.endsWith(s)) return word.slice(0, -s.length);
  return word;
}

const has = (tokens: string[], set: Set<string>) =>
  tokens.some((t) => set.has(t) || set.has(stripSuffix(t)) || (!/^[a-z]+$/.test(t) && [...set].some((w) => w.length >= 3 && t.startsWith(w))));

/**
 * Returns a Question when the text asks something instead of recording an entry.
 * A sentence with a money amount is always an entry ("করিম ৫০০ বাকি").
 */
export function detectQuestion(input: string): Question | null {
  const asked = /[?？]/.test(input);
  const tokens = normalizeBangla(input).toLowerCase().split(" ").filter(Boolean);
  if (!tokens.length) return null;
  const hasQuestionWord = tokens.some((t) => QUESTION_WORDS.has(t) || t.startsWith("কত"));
  if (!asked && !hasQuestionWord) return null;
  if (findNumbers(tokens).some((n) => n.value >= 1)) return null;

  const nameTokens = tokens.filter((t) => !FILLER.has(t) && !FILLER.has(stripSuffix(t)) && !/^\d+$/.test(t));
  if (nameTokens.length) nameTokens[nameTokens.length - 1] = stripSuffix(nameTokens[nameTokens.length - 1]);
  const name = normalizeName(nameTokens.join(" ")) ? nameTokens.join(" ") : null;

  const focus: Question["focus"] = has(tokens, COLLECT) ? "collected" : has(tokens, CREDIT) ? "credit" : "both";
  const period = has(tokens, TODAY) ? "today" : has(tokens, YESTERDAY) ? "yesterday" : has(tokens, MONTH) ? "month" : null;

  if (name) return { kind: "customer", name, focus };
  if (period) return { kind: period, name: null, focus };
  if (has(tokens, TOP)) return { kind: "top", name: null, focus: "both" };
  if (has(tokens, TOTAL) || has(tokens, CREDIT)) return { kind: "total", name: null, focus: "both" };
  return { kind: "unknown", name: null, focus: "both" };
}

export interface AskCustomer {
  id: string;
  name: string;
  balance: number;
  lastPaymentAt: Date | null;
}

export interface AskData {
  customers: AskCustomer[];
  totalDue: number;
  customersWithDue: number;
  today: { collected: number; credit: number };
  yesterday: { collected: number; credit: number };
  month: { collected: number; credit: number };
}

export interface Answer {
  text: string;
  customerId?: string;
}

/** Answer in plain spoken sentences (amounts written as "১,২০০ টাকা" so TTS reads them well). */
export function answerQuestion(q: Question, data: AskData, lang: "bn" | "en" = "bn", now = new Date()): Answer {
  const bn = lang === "bn";
  const tk = (n: number) => {
    const s = formatTaka(n, { lang }).slice(1);
    return bn ? `${s} টাকা` : `${s} taka`;
  };
  const people = (n: number) => (bn ? `${toBanglaDigits(n)} জন` : `${n} ${n === 1 ? "customer" : "customers"}`);

  if (q.kind === "customer" && q.name) {
    const found = matchCustomers(q.name, data.customers, 3);
    if (!found.length) {
      return { text: bn ? `"${q.name}" নামে কোনো কাস্টমার খাতায় পেলাম না।` : `I couldn't find a customer called "${q.name}".` };
    }
    const close = found.filter((f) => f.score >= 0.75 && f.score >= found[0].score - 0.05);
    if (close.length > 1) {
      const list = close.map((f) => `${f.customer.name} ${tk(Math.max(0, f.customer.balance))}`).join(bn ? ", " : ", ");
      return { text: bn ? `এই নামে ${people(close.length)} আছেন: ${list}।` : `There are ${close.length} customers with that name: ${list}.` };
    }
    const c = found[0].customer;
    let text: string;
    if (c.balance > 0) text = bn ? `${c.name}-এর কাছে মোট ${tk(c.balance)} বাকি।` : `${c.name} owes ${tk(c.balance)} in total.`;
    else if (c.balance < 0) text = bn ? `${c.name}-এর কোনো বাকি নেই, উল্টো ${tk(-c.balance)} আগাম জমা আছে।` : `${c.name} owes nothing and has ${tk(-c.balance)} paid in advance.`;
    else text = bn ? `${c.name}-এর কোনো বাকি নেই।` : `${c.name} owes nothing.`;
    if (c.lastPaymentAt) {
      const days = Math.max(0, Math.floor((now.getTime() - c.lastPaymentAt.getTime()) / 86_400_000));
      text += bn ? ` শেষ টাকা দিয়েছেন ${relativeDaysBn(days, "bn")}।` : ` Last payment was ${relativeDaysBn(days, "en")}.`;
    } else if (c.balance > 0) {
      text += bn ? " এখনো কোনো টাকা জমা দেননি।" : " No payments yet.";
    }
    return { text, customerId: c.id };
  }

  if (q.kind === "today" || q.kind === "yesterday" || q.kind === "month") {
    const p = data[q.kind];
    const when = bn ? { today: "আজ", yesterday: "গতকাল", month: "এই মাসে" }[q.kind] : { today: "Today", yesterday: "Yesterday", month: "This month" }[q.kind];
    const got = bn ? `${when} আদায় হয়েছে ${tk(p.collected)}` : `${when} you collected ${tk(p.collected)}`;
    const gave = bn ? `${when} বাকি দিয়েছেন ${tk(p.credit)}` : `${when} you gave ${tk(p.credit)} on credit`;
    if (q.focus === "collected") return { text: `${got}${bn ? "।" : "."}` };
    if (q.focus === "credit") return { text: `${gave}${bn ? "।" : "."}` };
    return { text: bn ? `${got}, আর বাকি দিয়েছেন ${tk(p.credit)}।` : `${got} and gave ${tk(p.credit)} on credit.` };
  }

  if (q.kind === "top") {
    const top = data.customers.filter((c) => c.balance > 0).sort((a, b) => b.balance - a.balance).slice(0, 3);
    if (!top.length) return { text: bn ? "এখন কারো কাছে কোনো বাকি নেই।" : "Nobody owes anything right now." };
    const list = top.map((c) => `${c.name} ${tk(c.balance)}`).join(", ");
    return { text: bn ? `সবচেয়ে বেশি বাকি: ${list}।` : `Biggest dues: ${list}.`, customerId: top[0].id };
  }

  if (q.kind === "total") {
    if (data.totalDue <= 0) return { text: bn ? "এখন কারো কাছে কোনো বাকি নেই।" : "Nobody owes anything right now." };
    return { text: bn ? `মোট বাকি ${tk(data.totalDue)}, ${people(data.customersWithDue)} কাস্টমারের কাছে।` : `Total due is ${tk(data.totalDue)}, from ${people(data.customersWithDue)}.` };
  }

  return {
    text: bn
      ? `প্রশ্নটা বুঝতে পারিনি। এভাবে জিজ্ঞেস করুন: "করিমের কত বাকি?", "আজ কত আদায় হলো?", "সবচেয়ে বেশি বাকি কার?"`
      : `Sorry, I didn't get that. Try: "How much does Karim owe?", "How much did I collect today?", "Who owes the most?"`,
  };
}

export const ASK_EXAMPLES_BN = ["করিমের কত বাকি?", "আজ কত আদায় হলো?", "সবচেয়ে বেশি বাকি কার?", "মোট বাকি কত?"];
export const ASK_EXAMPLES_EN = ["How much does Karim owe?", "How much did I collect today?", "Who owes the most?", "What is the total due?"];
