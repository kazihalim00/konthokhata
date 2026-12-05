"use client";

import { useActionState, useMemo, useState } from "react";
import Link from "next/link";
import { matchCustomers } from "@/lib/parser";
import { useCustomers } from "./customers-context";
import { createCustomer, updateCustomer, type ActionResult } from "@/app/actions/ledger";
import { useI18n } from "./prefs";

export function CustomerForm({ customer }: { customer?: { id: string; name: string; phone: string | null; note: string | null } }) {
  const action = customer ? updateCustomer.bind(null, customer.id) : createCustomer;
  const [state, formAction, pending] = useActionState<ActionResult | undefined, FormData>(action, undefined);
  const { L, m } = useI18n();
  const all = useCustomers();
  const [name, setName] = useState(customer?.name ?? "");
  const similar = useMemo(
    () => (name.trim().length >= 2 ? matchCustomers(name, all, 3).filter((r) => r.score >= 0.75 && r.customer.id !== customer?.id) : []),
    [name, all, customer?.id],
  );
  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="c-name" className="label">{L("নাম *", "Name *")}</label>
        <input id="c-name" name="name" value={name} onChange={(e) => setName(e.target.value)} required className="input" placeholder={L("যেমন: করিম মিয়া", "e.g. Karim Mia")} aria-describedby="c-name-similar" />
        <div id="c-name-similar" aria-live="polite">
          {similar.length > 0 && (
            <div className="mt-2 rounded-xl bg-amber-50 p-3 text-amber-950">
              <p className="font-medium">{L("⚠️ এই নামে আগেই কাস্টমার আছে। একই মানুষ হলে নতুন না বানিয়ে তাঁর পাতায় যান:", "⚠️ A customer with this name already exists. If it is the same person, open their page instead:")}</p>
              <ul className="mt-1 space-y-1">
                {similar.map((r) => (
                  <li key={r.customer.id}>
                    <Link href={`/app/customers/${r.customer.id}`} className="font-semibold underline">{r.customer.name} →</Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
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
