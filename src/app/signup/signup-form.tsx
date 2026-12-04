"use client";

import { useActionState } from "react";
import { signup } from "../actions/auth";

const FIELDS = [
  { name: "shopName", label: "দোকানের নাম", type: "text", placeholder: "যেমন: মায়ের দোয়া স্টোর", autoComplete: "organization" },
  { name: "ownerName", label: "আপনার নাম", type: "text", placeholder: "", autoComplete: "name" },
  { name: "phone", label: "মোবাইল নম্বর", type: "tel", placeholder: "01XXXXXXXXX", autoComplete: "tel" },
  { name: "password", label: "পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)", type: "password", placeholder: "", autoComplete: "new-password" },
] as const;

export function SignupForm() {
  const [state, action, pending] = useActionState(signup, undefined);
  return (
    <form action={action} className="mt-4 space-y-4" noValidate>
      {FIELDS.map((f) => (
        <div key={f.name}>
          <label htmlFor={f.name} className="label">{f.label}</label>
          <input
            id={f.name}
            name={f.name}
            type={f.type}
            placeholder={f.placeholder}
            autoComplete={f.autoComplete}
            className="input"
            required
            aria-invalid={!!state?.fieldErrors?.[f.name]}
            aria-describedby={`${f.name}-err`}
          />
          {state?.fieldErrors?.[f.name] && <p id={`${f.name}-err`} role="alert" className="mt-1 text-sm text-credit">{state.fieldErrors[f.name]}</p>}
        </div>
      ))}
      {state?.error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-credit">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>{pending ? "খোলা হচ্ছে..." : "খাতা খুলুন"}</button>
    </form>
  );
}
