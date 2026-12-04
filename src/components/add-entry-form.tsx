"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { addTransaction, type ActionResult } from "@/app/actions/ledger";
import { useI18n } from "./prefs";

export function AddEntryForm({ customerId }: { customerId: string }) {
  const [type, setType] = useState<"credit" | "payment">("credit");
  const [state, action, pending] = useActionState<ActionResult | undefined, FormData>(addTransaction, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  const { L, m } = useI18n();

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <section className="card p-5" aria-labelledby="add-entry">
      <h2 id="add-entry" className="text-lg font-bold">{L("নতুন হিসাব লিখুন", "Add an entry")}</h2>
      <form ref={formRef} action={action} className="mt-3 space-y-3">
        <input type="hidden" name="customerId" value={customerId} />
        <input type="hidden" name="type" value={type} />
        <div className="grid grid-cols-2 gap-2" role="group" aria-label={L("ধরন", "Type")}>
          <button type="button" aria-pressed={type === "credit"} onClick={() => setType("credit")} className={`btn border ${type === "credit" ? "border-credit bg-credit text-white" : "border-line bg-surface"}`}>
            {L("↑ বাকি দিলাম", "↑ Gave credit")}
          </button>
          <button type="button" aria-pressed={type === "payment"} onClick={() => setType("payment")} className={`btn border ${type === "payment" ? "border-payment bg-payment text-white" : "border-line bg-surface"}`}>
            {L("↓ জমা পেলাম", "↓ Got payment")}
          </button>
        </div>
        <div className="grid grid-cols-[1fr_1.3fr] gap-2">
          <div>
            <label htmlFor="amount" className="label">{L("টাকা", "Amount")}</label>
            <input id="amount" name="amount" inputMode="numeric" required className="input text-xl font-semibold" placeholder={L("যেমন ৫০০", "e.g. 500")} />
          </div>
          <div>
            <label htmlFor="note" className="label">{L("নোট", "Note")}</label>
            <input id="note" name="note" className="input" placeholder={L("যেমন: চাল, ডাল", "e.g. rice, lentils")} />
          </div>
        </div>
        {state && !state.ok && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-credit">{m(state.error)}</p>}
        {state?.ok && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-payment">✓ {m(state.message)}</p>}
        <button className={`btn w-full text-white ${type === "credit" ? "bg-credit" : "bg-payment"}`} disabled={pending}>
          {pending ? L("লেখা হচ্ছে...", "Saving...") : type === "credit" ? L("বাকি লিখুন", "Save credit") : L("জমা লিখুন", "Save payment")}
        </button>
      </form>
    </section>
  );
}
