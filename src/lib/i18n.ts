// Language + theme preferences shared by server and client code.
import { formatTaka, toBanglaDigits } from "./bangla";

export type Lang = "bn" | "en";
export const LANG_COOKIE = "bk_lang";
export const THEME_COOKIE = "bk_theme";
export const SIZE_COOKIE = "bk_size";
export const LOGO_COOKIE = "bk_logo";
export type LogoColor = "red" | "green";
export const isLogo = (v: unknown): v is LogoColor => v === "red" || v === "green";
export type TextSize = "normal" | "large";
export const isSize = (v: unknown): v is TextSize => v === "normal" || v === "large";

export const THEMES = [
  { id: "classic", bn: "হালখাতা লাল", en: "Halkhata Red", colors: ["#fbf7ef", "#9f1239", "#047857"] },
  { id: "dark", bn: "রাতের মোড", en: "Night", colors: ["#141110", "#fb7185", "#34d399"] },
  { id: "ocean", bn: "সমুদ্র নীল", en: "Ocean Blue", colors: ["#eef6fb", "#0e7490", "#047857"] },
  { id: "forest", bn: "সবুজ মাঠ", en: "Green Field", colors: ["#f2f7ee", "#166534", "#b91c1c"] },
  { id: "contrast", bn: "হাই কনট্রাস্ট", en: "High Contrast", colors: ["#ffffff", "#000000", "#7a0019"] },
] as const;
export type ThemeId = (typeof THEMES)[number]["id"];

export const isLang = (v: unknown): v is Lang => v === "bn" || v === "en";
export const isTheme = (v: unknown): v is ThemeId => THEMES.some((t) => t.id === v);

/** English for messages returned by server actions (they are written in Bangla). */
const MSG_EN: Record<string, string> = {
  "নাম দিন": "Enter a name",
  "সঠিক মোবাইল নম্বর দিন": "Enter a valid mobile number",
  "সঠিক মোবাইল নম্বর দিন (০১XXXXXXXXX)": "Enter a valid mobile number (01XXXXXXXXX)",
  "তথ্য সংরক্ষিত হয়েছে": "Saved",
  "টাকার পরিমাণ দিন": "Enter the amount",
  "পরিমাণ অনেক বেশি": "Amount is too large",
  "কাস্টমার পাওয়া যায়নি": "Customer not found",
  "বাকি লেখা হয়েছে": "Credit recorded",
  "জমা লেখা হয়েছে": "Payment recorded",
  "তথ্য অসম্পূর্ণ": "Some information is missing",
  "কাস্টমার বেছে নিন": "Choose a customer",
  "দোকানের নাম দিন": "Enter the shop name",
  "আপনার নাম দিন": "Enter your name",
  "সঠিক বিকাশ নম্বর দিন": "Enter a valid bKash number",
  "সেটিংস সংরক্ষিত হয়েছে": "Settings saved",
  "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে": "Password must be at least 6 characters",
  "এই নম্বরে আগেই অ্যাকাউন্ট আছে, লগইন করুন": "An account already exists for this number, please log in",
  "মোবাইল নম্বর বা পাসওয়ার্ড ভুল": "Wrong mobile number or password",
  "মুছে ফেলা হয়েছে": "Deleted",
};

export interface I18n {
  lang: Lang;
  /** Pick the string for the current language. */
  L: (bn: string, en: string) => string;
  /** Number in the current script. */
  n: (v: number | string) => string;
  /** Money in the current script. */
  taka: (amount: number, opts?: { sign?: boolean }) => string;
  /** Translate a server-action message. */
  m: (msg: string | undefined | null) => string;
}

export function makeI18n(lang: Lang): I18n {
  return {
    lang,
    L: (bn, en) => (lang === "en" ? en : bn),
    n: (v) => (lang === "en" ? String(v) : toBanglaDigits(v)),
    taka: (amount, opts) => formatTaka(amount, { ...opts, lang }),
    m: (msg) => (msg ? (lang === "en" ? (MSG_EN[msg] ?? msg) : msg) : ""),
  };
}
