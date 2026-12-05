"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { confirmClaim, rejectClaim } from "@/app/actions/claims";
import { methodLabel, type ClaimMethod } from "@/lib/claim";
import { formatDateTimeBn } from "@/lib/time";
import { useI18n } from "./prefs";

export interface PendingClaim {
  id: string;
  amount: number;
  method: ClaimMethod;
  trxId: string | null;
  note: string | null;
  createdAt: Date;
  customerId: string;
  customerName: string;
}

/** Owner side: customers who said "I paid". One tap to add it to the ledger. */
export function ClaimsPanel({ claims }: { claims: PendingClaim[] }) {
  const { L, n, taka, lang } = useI18n();
  const [pending, start] = useTransition();
  // Resolved claims stay visible with their outcome even after the page data refreshes.
  const [resolved, setResolved] = useState<Record<string, { claim: PendingClaim; status: "confirmed" | "rejected" }>>({});
  const done = Object.fromEntries(Object.entries(resolved).map(([k, v]) => [k, v.status]));
  const list = [...claims.filter((c) => !resolved[c.id]), ...Object.values(resolved).map((r) => r.claim)];
  const [error, setError] = useState<string | null>(null);
  if (!list.length) return null;
  const open = list.filter((c) => !done[c.id]).length;

  return (
    <section aria-labelledby="claims" className="card border-2 border-emerald-300 p-5">
      <h2 id="claims" className="text-xl font-bold">{L("💸 কাস্টমার বলছেন টাকা দিয়েছেন", "💸 Customers say they paid")}</h2>
      <p className="mt-1 text-sm text-muted">
        {open
          ? L(`${n(open)}টি মিলিয়ে দেখা বাকি। বিকাশ/নগদ অ্যাপে TrxID মিলিয়ে “পেয়েছি” চাপুন।`, `${open} to check. Match the TrxID in your bKash/Nagad app, then tap “Received”.`)
          : L("সব দেখা হয়ে গেছে।", "All checked.")}
      </p>
      <ul className="mt-3 space-y-3">
        {list.map((c) => (
          <li key={c.id} className="rounded-xl border border-line p-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Link href={`/app/customers/${c.customerId}`} className="font-semibold underline-offset-4 hover:underline">{c.customerName}</Link>
                <p className="text-sm text-muted">
                  {methodLabel(c.method, lang)}
                  {c.trxId && (
                    <>
                      {" · TrxID "}
                      <span className="font-mono font-semibold text-ink">{c.trxId}</span>
                    </>
                  )}
                  {" · "}
                  {formatDateTimeBn(new Date(c.createdAt), lang)}
                </p>
                {c.note && <p className="mt-1 text-sm">“{c.note}”</p>}
              </div>
              <span className="text-xl font-bold text-payment tabular-nums">{taka(c.amount)}</span>
            </div>
            {done[c.id] ? (
              <p role="status" className={`mt-2 font-medium ${done[c.id] === "confirmed" ? "text-payment" : "text-muted"}`}>
                {done[c.id] === "confirmed" ? L("✓ খাতায় জমা হিসেবে তোলা হয়েছে", "✓ Added to the ledger as a payment") : L("✗ বাতিল করা হয়েছে", "✗ Rejected")}
              </p>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      const r = await rejectClaim(c.id);
                      if (!r.ok) return setError(r.error ?? null);
                      setResolved((d) => ({ ...d, [c.id]: { claim: c, status: "rejected" } }));
                    })
                  }
                  className="btn-outline"
                >
                  {L("✗ পাইনি", "✗ Not received")}
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      const r = await confirmClaim(c.id);
                      if (!r.ok) return setError(r.error ?? null);
                      setResolved((d) => ({ ...d, [c.id]: { claim: c, status: "confirmed" } }));
                    })
                  }
                  className="btn bg-payment text-white"
                >
                  {L("✓ পেয়েছি, খাতায় তুলুন", "✓ Received, add it")}
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="mt-3 rounded-lg bg-rose-50 p-3 text-credit">{error}</p>}
    </section>
  );
}
