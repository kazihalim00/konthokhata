"use client";

import { useMemo, useState } from "react";
import { logReminder } from "@/app/actions/ledger";
import { formatTaka, toBanglaDigits } from "@/lib/bangla";
import { buildInstallmentPlan, buildInstallmentText, FREQUENCY_BN, type Frequency } from "@/lib/installment";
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
  const plan = useMemo(() => buildInstallmentPlan(balance, count, freq, new Date(startIso)), [balance, count, freq, startIso]);
  const text = buildInstallmentText({ customerName, shopName, balance, plan, frequency: freq, bkashNumber });

  return (
    <section className="card p-5" aria-labelledby="installment">
      <h2 id="installment" className="text-lg font-bold">🗓️ কিস্তি প্ল্যান</h2>
      <p className="mt-1 text-muted">
        {suggested ? "বাকি অনেক দিন ধরে আটকে আছে। ছোট কিস্তিতে চাইলে আদায়ের সম্ভাবনা বাড়ে।" : "একবারে দিতে না পারলে সহজ কিস্তি প্রস্তাব করুন।"}
      </p>

      <fieldset className="mt-4">
        <legend className="label">কয় কিস্তি?</legend>
        <div className="mt-1 grid grid-cols-4 gap-2">
          {COUNTS.map((c) => (
            <label key={c} className={`cursor-pointer rounded-xl border p-2 text-center font-semibold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand ${count === c ? "border-brand bg-rose-50 text-brand" : "border-stone-300 bg-white"}`}>
              <input type="radio" name="inst-count" value={c} checked={count === c} onChange={() => setCount(c)} className="sr-only" />
              {toBanglaDigits(c)}টি
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-3">
        <legend className="label">কত দিন পরপর?</legend>
        <div className="mt-1 grid grid-cols-3 gap-2">
          {FREQS.map((f) => (
            <label key={f} className={`cursor-pointer rounded-xl border p-2 text-center text-sm font-semibold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand ${freq === f ? "border-brand bg-rose-50 text-brand" : "border-stone-300 bg-white"}`}>
              <input type="radio" name="inst-freq" value={f} checked={freq === f} onChange={() => setFreq(f)} className="sr-only" />
              {FREQUENCY_BN[f]}
            </label>
          ))}
        </div>
      </fieldset>

      <ol className="mt-4 divide-y divide-line rounded-xl bg-stone-50" aria-label="কিস্তির তালিকা">
        {plan.map((p) => (
          <li key={p.no} className="flex items-center justify-between px-4 py-2">
            <span>
              <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-white text-sm font-bold ring-1 ring-line">{toBanglaDigits(p.no)}</span>
              {formatShortDateBn(p.due)}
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
            প্ল্যান পাঠান
          </a>
        ) : (
          <span className="rounded-lg bg-amber-50 p-2 text-sm text-amber-900">পাঠাতে মোবাইল নম্বর লাগবে</span>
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
          {copied ? "✓ কপি হয়েছে" : "মেসেজ কপি"}
        </button>
      </div>
      <p className="sr-only" aria-live="polite">{copied ? "মেসেজ কপি হয়েছে" : ""}</p>
    </section>
  );
}
