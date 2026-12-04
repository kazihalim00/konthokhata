"use client";

import { useActionState } from "react";
import { updateSettings, type ActionResult } from "@/app/actions/ledger";

export function SettingsForm({ shop }: { shop: { name: string; ownerName: string; bkashNumber: string | null } }) {
  const [state, action, pending] = useActionState<ActionResult | undefined, FormData>(updateSettings, undefined);
  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="s-name" className="label">দোকানের নাম</label>
        <input id="s-name" name="name" defaultValue={shop.name} className="input" required />
      </div>
      <div>
        <label htmlFor="s-owner" className="label">মালিকের নাম</label>
        <input id="s-owner" name="ownerName" defaultValue={shop.ownerName} className="input" required />
      </div>
      <div>
        <label htmlFor="s-bkash" className="label">বিকাশ নম্বর (রিমাইন্ডারে যাবে)</label>
        <input id="s-bkash" name="bkashNumber" type="tel" defaultValue={shop.bkashNumber ?? ""} className="input" placeholder="01XXXXXXXXX" />
      </div>
      {state && !state.ok && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-credit">{state.error}</p>}
      {state?.ok && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-payment">✓ {state.message}</p>}
      <button className="btn-primary w-full" disabled={pending}>{pending ? "সংরক্ষণ হচ্ছে..." : "সংরক্ষণ করুন"}</button>
    </form>
  );
}
