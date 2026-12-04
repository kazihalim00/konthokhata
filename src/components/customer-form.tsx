"use client";

import { useActionState } from "react";
import { createCustomer, updateCustomer, type ActionResult } from "@/app/actions/ledger";

export function CustomerForm({ customer }: { customer?: { id: string; name: string; phone: string | null; note: string | null } }) {
  const action = customer ? updateCustomer.bind(null, customer.id) : createCustomer;
  const [state, formAction, pending] = useActionState<ActionResult | undefined, FormData>(action, undefined);
  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="c-name" className="label">নাম *</label>
        <input id="c-name" name="name" defaultValue={customer?.name} required className="input" placeholder="যেমন: করিম মিয়া" />
      </div>
      <div>
        <label htmlFor="c-phone" className="label">মোবাইল (রিমাইন্ডার পাঠাতে)</label>
        <input id="c-phone" name="phone" type="tel" inputMode="tel" defaultValue={customer?.phone ?? ""} className="input" placeholder="01XXXXXXXXX" />
      </div>
      <div>
        <label htmlFor="c-note" className="label">নোট</label>
        <input id="c-note" name="note" defaultValue={customer?.note ?? ""} className="input" placeholder="ঠিকানা বা পরিচিতি" />
      </div>
      {state && !state.ok && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-credit">{state.error}</p>}
      {state?.ok && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-payment">{state.message}</p>}
      <button className="btn-primary w-full" disabled={pending}>{pending ? "সংরক্ষণ হচ্ছে..." : customer ? "সংরক্ষণ করুন" : "কাস্টমার যোগ করুন"}</button>
    </form>
  );
}
