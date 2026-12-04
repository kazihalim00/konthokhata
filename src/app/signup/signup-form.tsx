"use client";

import { useActionState } from "react";
import { signup } from "../actions/auth";
import { useI18n } from "@/components/prefs";

const FIELDS = [
  { name: "shopName", label: "দোকানের নাম", en: "Shop name", type: "text", placeholder: "যেমন: মায়ের দোয়া স্টোর", placeholderEn: "e.g. Mayer Doa Store", autoComplete: "organization" },
  { name: "ownerName", label: "আপনার নাম", en: "Your name", type: "text", placeholder: "", placeholderEn: "", autoComplete: "name" },
  { name: "phone", label: "মোবাইল নম্বর", en: "Mobile number", type: "tel", placeholder: "01XXXXXXXXX", placeholderEn: "01XXXXXXXXX", autoComplete: "tel" },
  { name: "password", label: "পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)", en: "Password (at least 6 characters)", type: "password", placeholder: "", placeholderEn: "", autoComplete: "new-password" },
] as const;

export function SignupForm() {
  const [state, action, pending] = useActionState(signup, undefined);
  const { L, m } = useI18n();
  return (
    <form action={action} className="mt-4 space-y-4" noValidate>
      {FIELDS.map((f) => (
        <div key={f.name}>
          <label htmlFor={f.name} className="label">{L(f.label, f.en)}</label>
          <input
            id={f.name}
            name={f.name}
            type={f.type}
            placeholder={L(f.placeholder, f.placeholderEn)}
            autoComplete={f.autoComplete}
            className="input"
            required
            aria-invalid={!!state?.fieldErrors?.[f.name]}
            aria-describedby={`${f.name}-err`}
          />
          {state?.fieldErrors?.[f.name] && <p id={`${f.name}-err`} role="alert" className="mt-1 text-sm text-credit">{m(state.fieldErrors[f.name])}</p>}
        </div>
      ))}
      {state?.error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-credit">{m(state.error)}</p>}
      <button className="btn-primary w-full" disabled={pending}>{pending ? L("খোলা হচ্ছে...", "Opening...") : L("খাতা খুলুন", "Open ledger")}</button>
    </form>
  );
}
