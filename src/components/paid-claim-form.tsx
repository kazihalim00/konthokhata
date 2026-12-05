"use client";

import { useActionState, useState } from "react";
import { claimPayment, type ClaimResult } from "@/app/actions/claims";
import { CLAIM_METHODS, methodLabel, needsTrxId, type ClaimMethod } from "@/lib/claim";
import { useI18n } from "./prefs";

/** Customer side: "I paid" with method + TrxID. The owner confirms before it counts. */
export function PaidClaimForm({ token, balance, hasBkash }: { token: string; balance: number; hasBkash: boolean }) {
  const [state, formAction, pending] = useActionState<ClaimResult, FormData>(claimPayment.bind(null, token), undefined);
  const { L, lang } = useI18n();
  const [open, setOpen] = useState(false);
  const [method, setMethod] = useState<ClaimMethod>(hasBkash ? "bkash" : "cash");

  if (state?.ok)
    return (
      <p role="status" className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-4 text-center text-lg font-medium text-emerald-900">
        ✅ {state.message}
      </p>
    );

  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn w-full border-2 border-emerald-600 bg-surface text-emerald-800 hover:bg-emerald-50 print-hide">
        {L("✅ টাকা দিয়েছি? দোকানদারকে জানান", "✅ Already paid? Tell the shop")}
      </button>
    );

  return (
    <form action={formAction} className="card space-y-4 p-5 print-hide" aria-labelledby="claim-title">
      <h2 id="claim-title" className="text-xl font-bold">{L("টাকা দিয়েছি", "I have paid")}</h2>
      <fieldset>
        <legend className="label">{L("কীভাবে দিয়েছেন?", "How did you pay?")}</legend>
        <div className="flex flex-wrap gap-2">
          {CLAIM_METHODS.map((m) => (
            <label key={m} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 ${method === m ? "border-brand bg-rose-50 font-semibold" : "border-line bg-surface"}`}>
              <input type="radio" name="method" value={m} checked={method === m} onChange={() => setMethod(m)} className="size-4 accent-brand" />
              {methodLabel(m, lang)}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="claim-amount" className="label">{L("কত টাকা?", "How much?")}</label>
        <input id="claim-amount" name="amount" inputMode="numeric" required defaultValue={balance > 0 ? String(balance) : ""} className="input text-xl font-semibold" />
      </div>
      {needsTrxId(method) && (
        <div>
          <label htmlFor="claim-trx" className="label">{L("TrxID (পেমেন্টের মেসেজে আছে)", "TrxID (in your payment SMS)")}</label>
          <input id="claim-trx" name="trxId" required autoComplete="off" autoCapitalize="characters" className="input font-mono uppercase tracking-wider" placeholder="9A7B3C2D1E" aria-describedby="claim-trx-help" />
          <p id="claim-trx-help" className="mt-1 text-sm text-muted">{L("টাকা পাঠানোর পর যে SMS আসে, তাতে “TrxID” লেখার পরের কোডটা।", "The code after “TrxID” in the SMS you got after sending money.")}</p>
        </div>
      )}
      <div>
        <label htmlFor="claim-note" className="label">{L("কিছু বলার থাকলে (ঐচ্ছিক)", "Message (optional)")}</label>
        <input id="claim-note" name="note" maxLength={120} className="input" />
      </div>
      {state && !state.ok && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-credit">{state.error}</p>}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setOpen(false)} className="btn-outline">{L("বাদ দিন", "Cancel")}</button>
        <button className="btn-primary" disabled={pending}>{pending ? L("পাঠানো হচ্ছে...", "Sending...") : L("জানিয়ে দিন", "Send")}</button>
      </div>
      <p className="text-sm text-muted">{L("দোকানদার মিলিয়ে দেখার পর আপনার হিসাব থেকে টাকাটা কমবে।", "Your due goes down after the shop checks the payment.")}</p>
    </form>
  );
}
