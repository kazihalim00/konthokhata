"use client";

import { RISK_LABEL_BN, RISK_LABEL_EN, type RiskLevel } from "@/lib/risk";
import { useI18n } from "./prefs";

export function Money({ amount, className = "", tone }: { amount: number; className?: string; tone?: "credit" | "payment" | "auto" | "plain" }) {
  const color =
    tone === "credit" ? "text-credit" : tone === "payment" ? "text-payment" : tone === "auto" ? (amount > 0 ? "text-credit" : "text-payment") : "";
  const { taka } = useI18n();
  return <span className={`tabular-nums font-semibold ${color} ${className}`}>{taka(amount)}</span>;
}

const RISK_STYLE: Record<RiskLevel, string> = {
  safe: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  watch: "bg-amber-50 text-amber-900 ring-amber-200",
  risky: "bg-red-50 text-red-800 ring-red-200",
  new: "bg-sky-50 text-sky-800 ring-sky-200",
};
const RISK_ICON: Record<RiskLevel, string> = { safe: "●", watch: "▲", risky: "■", new: "◆" };

/** Colour + shape + text so it is readable without colour vision. */
export function RiskBadge({ level, score }: { level: RiskLevel; score?: number }) {
  const { lang, L } = useI18n();
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-sm font-medium ring-1 ${RISK_STYLE[level]}`}>
      <span aria-hidden>{RISK_ICON[level]}</span>
      {lang === "en" ? RISK_LABEL_EN[level] : RISK_LABEL_BN[level]}
      {score !== undefined && level !== "new" ? <span className="sr-only">, {L("স্কোর", "score")} {score}</span> : null}
    </span>
  );
}

export function Avatar({ name }: { name: string }) {
  const letter = name.trim().charAt(0) || "?";
  const hues = ["bg-rose-100 text-rose-800", "bg-amber-100 text-amber-800", "bg-emerald-100 text-emerald-800", "bg-sky-100 text-sky-800", "bg-violet-100 text-violet-800"];
  const h = hues[[...name].reduce((s, ch) => s + ch.charCodeAt(0), 0) % hues.length];
  return (
    <span aria-hidden className={`grid size-11 shrink-0 place-items-center rounded-full text-lg font-bold ${h}`}>
      {letter}
    </span>
  );
}

export function StatCard({ label, value, hint, tone }: { label: string; value: React.ReactNode; hint?: React.ReactNode; tone?: "credit" | "payment" }) {
  const border = tone === "credit" ? "border-l-credit" : tone === "payment" ? "border-l-payment" : "border-l-stone-300";
  return (
    <div className={`card border-l-4 ${border} p-4`}>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-2xl">{value}</p>
      {hint ? <p className="mt-1 text-sm text-muted">{hint}</p> : null}
    </div>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  const { L } = useI18n();
  return (
    <span className={`inline-flex items-center gap-2 font-bold ${className}`}>
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect x="3" y="4" width="22" height="25" rx="3" fill="var(--brand)" />
        <rect x="7" y="9" width="12" height="2" rx="1" fill="#fde68a" />
        <rect x="7" y="14" width="9" height="2" rx="1" fill="#fde68a" />
        <circle cx="24" cy="21" r="7" fill="var(--surface)" stroke="var(--brand)" strokeWidth="2" />
        <rect x="22" y="16.5" width="4" height="6.5" rx="2" fill="var(--brand)" />
        <path d="M20.5 21.5a3.5 3.5 0 0 0 7 0" stroke="var(--brand)" strokeWidth="1.5" fill="none" />
      </svg>
      <span className="text-xl">{L("কণ্ঠখাতা", "KonthoKhata")}</span>
    </span>
  );
}
