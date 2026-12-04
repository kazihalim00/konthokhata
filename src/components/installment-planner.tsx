"use client";

import { useMemo, useState } from "react";
import { logReminder } from "@/app/actions/ledger";
import { useI18n } from "./prefs";
import { buildInstallmentPlan, buildInstallmentText, FREQUENCY_BN, FREQUENCY_EN, type Frequency } from "@/lib/installment";
import { whatsappLink } from "@/lib/reminder";
import { formatShortDateBn } from "@/lib/time";

const COUNTS = [2, 3, 4, 6];
const FREQS: Frequency[] = ["weekly", "biweekly", "monthly"];

export function InstallmentPlanner({
  customerId,
  customerName,
  shopName,
  balance,
  phone,
  bkashNumber,
  startIso,
  suggested,
}: {
  customerId: string;
  customerName: string;
  shopName: string;
  balance: number;
  phone: string | null;
  bkashNumber: string | null;
  startIso: string;
  suggested: boolean;
}) {
  const [count, setCount] = useState(balance >= 3000 ? 4 : 3);
  const [freq, setFreq] = useState<Frequency>(balance >= 5000 ? "biweekly" : "weekly");
  const [copied, setCopied] = useState(false);
  const { L, n: toBanglaDigits, taka: formatTaka, lang } = useI18n();
  const plan = useMemo(() => buildInstallmentPlan(balance, count, freq, new Date(startIso)), [balance, count, freq, startIso]);
  const text = buildInstallmentText({ customerName, shopName, balance, plan, frequency: freq, bkashNumber });

  return (
    <section className="card p-5" aria-labelledby="installment">
      <h2 id="installment" className="text-lg font-bold">{L("🗓️ কিস্তি প্ল্যান", "🗓️ Installment plan")}</h2>
      <p className="mt-1 text-muted">
        {suggested ? L("বাকি অনেক দিন ধরে আটকে আছে। ছোট কিস্তিতে চাইলে আদায়ের সম্ভাবনা বাড়ে।", "This due has been stuck for a while. Asking in small installments makes collection more likely.") : L("একবারে দিতে না পারলে সহজ কিস্তি প্রস্তাব করুন।", "If they can't pay at once, offer easy installments.")}
      </p>

      <fieldset className="mt-4">
        <legend className="label">{L("কয় কিস্তি?", "How many installments?")}</legend>
        <div className="mt-1 grid grid-cols-4 gap-2">
          {COUNTS.map((c) => (
            <label key={c} className={`cursor-pointer rounded-xl border p-2 text-center font-semibold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand ${count === c ? "border-brand bg-rose-50 text-brand" : "border-stone-300 bg-surface"}`}>
              <input type="radio" name="inst-count" value={c} checked={count === c} onChange={() => setCount(c)} className="sr-only" />
              {L(`${toBanglaDigits(c)}টি`, String(c))}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-3">
        <legend className="label">{L("কত দিন পরপর?", "How often?")}</legend>
        <div className="mt-1 grid grid-cols-3 gap-2">
          {FREQS.map((f) => (
            <label key={f} className={`cursor-pointer rounded-xl border p-2 text-center text-sm font-semibold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand ${freq === f ? "border-brand bg-rose-50 text-brand" : "border-stone-300 bg-surface"}`}>
              <input type="radio" name="inst-freq" value={f} checked={freq === f} onChange={() => setFreq(f)} className="sr-only" />
              {lang === "en" ? FREQUENCY_EN[f] : FREQUENCY_BN[f]}
            </label>
          ))}
        </div>
      </fieldset>

      <ol className="mt-4 divide-y divide-line rounded-xl bg-stone-50" aria-label={L("কিস্তির তালিকা", "Installment schedule")}>
        {plan.map((p) => (
          <li key={p.no} className="flex items-center justify-between px-4 py-2">
            <span>
              <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-surface text-sm font-bold ring-1 ring-line">{toBanglaDigits(p.no)}</span>
              {formatShortDateBn(p.due, lang)}
            </span>
            <span className="font-semibold tabular-nums">{formatTaka(p.amount)}</span>
          </li>
        ))}
      </ol>

      <div className="mt-4 grid grid-cols-2 gap-2">
        {phone ? (
          <a
            href={whatsappLink(phone, text)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => logReminder(customerId, "whatsapp", balance)}
            className="btn bg-[#075E54] text-white hover:bg-[#054d45]"
          >
            {L("প্ল্যান পাঠান", "Send plan")}
          </a>
        ) : (
          <span className="rounded-lg bg-amber-50 p-2 text-sm text-amber-900">{L("পাঠাতে মোবাইল নম্বর লাগবে", "Needs a mobile number to send")}</span>
        )}
        <button
          type="button"
          className="btn-outline"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {}
          }}
        >
          {copied ? L("✓ কপি হয়েছে", "✓ Copied") : L("মেসেজ কপি", "Copy message")}
        </button>
      </div>
      <p className="sr-only" aria-live="polite">{copied ? L("মেসেজ কপি হয়েছে", "Message copied") : ""}</p>
    </section>
  );
}
