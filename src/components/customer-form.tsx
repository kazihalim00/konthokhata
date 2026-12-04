"use client";

import { useActionState } from "react";
import { createCustomer, updateCustomer, type ActionResult } from "@/app/actions/ledger";
import { useI18n } from "./prefs";

export function CustomerForm({ customer }: { customer?: { id: string; name: string; phone: string | null; note: string | null } }) {
  const action = customer ? updateCustomer.bind(null, customer.id) : createCustomer;
  const [state, formAction, pending] = useActionState<ActionResult | undefined, FormData>(action, undefined);
  const { L, m } = useI18n();
  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="c-name" className="label">{L("নাম *", "Name *")}</label>
        <input id="c-name" name="name" defaultValue={customer?.name} required className="input" placeholder={L("যেমন: করিম মিয়া", "e.g. Karim Mia")} />
      </div>
      <div>
        <label htmlFor="c-phone" className="label">{L("মোবাইল (রিমাইন্ডার পাঠাতে)", "Mobile (for reminders)")}</label>
        <input id="c-phone" name="phone" type="tel" inputMode="tel" defaultValue={customer?.phone ?? ""} className="input" placeholder="01XXXXXXXXX" />
      </div>
      <div>
        <label htmlFor="c-note" className="label">{L("নোট", "Note")}</label>
        <input id="c-note" name="note" defaultValue={customer?.note ?? ""} className="input" placeholder={L("ঠিকানা বা পরিচিতি", "Address or how you know them")} />
      </div>
      {state && !state.ok && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-credit">{m(state.error)}</p>}
      {state?.ok && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-payment">{m(state.message)}</p>}
      <button className="btn-primary w-full" disabled={pending}>{pending ? L("সংরক্ষণ হচ্ছে...", "Saving...") : customer ? L("সংরক্ষণ করুন", "Save") : L("কাস্টমার যোগ করুন", "Add customer")}</button>
    </form>
  );
}
