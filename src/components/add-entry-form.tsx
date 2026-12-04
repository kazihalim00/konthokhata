"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { addTransaction, type ActionResult } from "@/app/actions/ledger";

export function AddEntryForm({ customerId }: { customerId: string }) {
  const [type, setType] = useState<"credit" | "payment">("credit");
  const [state, action, pending] = useActionState<ActionResult | undefined, FormData>(addTransaction, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <section className="card p-5" aria-labelledby="add-entry">
      <h2 id="add-entry" className="text-lg font-bold">নতুন হিসাব লিখুন</h2>
      <form ref={formRef} action={action} className="mt-3 space-y-3">
        <input type="hidden" name="customerId" value={customerId} />
        <input type="hidden" name="type" value={type} />
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="ধরন">
          <button type="button" aria-pressed={type === "credit"} onClick={() => setType("credit")} className={`btn border ${type === "credit" ? "border-credit bg-credit text-white" : "border-line bg-white"}`}>
            ↑ বাকি দিলাম
          </button>
          <button type="button" aria-pressed={type === "payment"} onClick={() => setType("payment")} className={`btn border ${type === "payment" ? "border-payment bg-payment text-white" : "border-line bg-white"}`}>
            ↓ জমা পেলাম
          </button>
        </div>
        <div className="grid grid-cols-[1fr_1.3fr] gap-2">
          <div>
            <label htmlFor="amount" className="label">টাকা</label>
            <input id="amount" name="amount" inputMode="numeric" required className="input text-xl font-semibold" placeholder="যেমন ৫০০" />
          </div>
          <div>
            <label htmlFor="note" className="label">নোট</label>
            <input id="note" name="note" className="input" placeholder="যেমন: চাল, ডাল" />
          </div>
        </div>
        {state && !state.ok && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-credit">{state.error}</p>}
        {state?.ok && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-payment">✓ {state.message}</p>}
        <button className={`btn w-full text-white ${type === "credit" ? "bg-credit" : "bg-payment"}`} disabled={pending}>
          {pending ? "লেখা হচ্ছে..." : type === "credit" ? "বাকি লিখুন" : "জমা লিখুন"}
        </button>
      </form>
    </section>
  );
}
