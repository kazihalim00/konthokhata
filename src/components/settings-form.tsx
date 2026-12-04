"use client";

import { useActionState } from "react";
import { updateSettings, type ActionResult } from "@/app/actions/ledger";
import { useI18n } from "./prefs";

export function SettingsForm({ shop }: { shop: { name: string; ownerName: string; bkashNumber: string | null } }) {
  const [state, action, pending] = useActionState<ActionResult | undefined, FormData>(updateSettings, undefined);
  const { L, m } = useI18n();
  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="s-name" className="label">{L("দোকানের নাম", "Shop name")}</label>
        <input id="s-name" name="name" defaultValue={shop.name} className="input" required />
      </div>
      <div>
        <label htmlFor="s-owner" className="label">{L("মালিকের নাম", "Owner name")}</label>
        <input id="s-owner" name="ownerName" defaultValue={shop.ownerName} className="input" required />
      </div>
      <div>
        <label htmlFor="s-bkash" className="label">{L("বিকাশ নম্বর (রিমাইন্ডারে যাবে)", "bKash number (shown in reminders)")}</label>
        <input id="s-bkash" name="bkashNumber" type="tel" defaultValue={shop.bkashNumber ?? ""} className="input" placeholder="01XXXXXXXXX" />
      </div>
      {state && !state.ok && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-credit">{m(state.error)}</p>}
      {state?.ok && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-payment">✓ {m(state.message)}</p>}
      <button className="btn-primary w-full" disabled={pending}>{pending ? L("সংরক্ষণ হচ্ছে...", "Saving...") : L("সংরক্ষণ করুন", "Save")}</button>
    </form>
  );
}
