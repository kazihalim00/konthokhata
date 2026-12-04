// Bangladesh has no DST: Asia/Dhaka is always UTC+6. Servers (Vercel) run in UTC,
// so compute calendar parts explicitly to keep "today" / "this month" correct.
const OFFSET_MS = 6 * 60 * 60 * 1000;

export function dhakaParts(d: Date) {
  const shifted = new Date(d.getTime() + OFFSET_MS);
  return { year: shifted.getUTCFullYear(), month: shifted.getUTCMonth(), day: shifted.getUTCDate() };
}

export function sameDhakaDay(a: Date, b: Date) {
  const x = dhakaParts(a);
  const y = dhakaParts(b);
  return x.year === y.year && x.month === y.month && x.day === y.day;
}

export function sameDhakaMonth(a: Date, year: number, month: number) {
  const x = dhakaParts(a);
  return x.year === year && x.month === month;
}

const BN = "০১২৩৪৫৬৭৮৯";
const bn = (n: number, pad = 0) => String(n).padStart(pad, "0").replace(/\d/g, (x) => BN[Number(x)]);

/** "সকাল ৯:০৫", "রাত ১০:৩০" – the way people say time in Bangladesh. */
export function formatTimeBn(d: Date, lang: "bn" | "en" = "bn") {
  const shifted = new Date(d.getTime() + OFFSET_MS);
  const h = shifted.getUTCHours();
  const m = shifted.getUTCMinutes();
  if (lang === "en") return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
  const period = h < 4 ? "রাত" : h < 6 ? "ভোর" : h < 12 ? "সকাল" : h < 15 ? "দুপুর" : h < 18 ? "বিকাল" : h < 20 ? "সন্ধ্যা" : "রাত";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${period} ${bn(h12)}:${bn(m, 2)}`;
}

export function formatDateTimeBn(d: Date, lang: "bn" | "en" = "bn") {
  const y = dhakaParts(d).year;
  return `${formatShortDateBn(d, lang)} ${lang === "en" ? y : bn(y)}, ${formatTimeBn(d, lang)}`;
}

export function formatShortDateBn(d: Date, lang: "bn" | "en" = "bn") {
  return new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "bn-BD", { timeZone: "Asia/Dhaka", day: "numeric", month: "short" }).format(d);
}

/** Whole days between `d` and now. */
export function daysSince(d: Date | string, now: number = Date.now()) {
  return Math.floor((now - new Date(d).getTime()) / 86_400_000);
}
