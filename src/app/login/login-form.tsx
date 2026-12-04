"use client";

import { useActionState } from "react";
import { login } from "../actions/auth";
import { useI18n } from "@/components/prefs";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  const { L, m } = useI18n();
  return (
    <form action={action} className="mt-4 space-y-4" noValidate>
      <div>
        <label htmlFor="phone" className="label">{L("মোবাইল নম্বর", "Mobile number")}</label>
        <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" className="input" required aria-describedby="phone-err" />
        {state?.fieldErrors?.phone && <p id="phone-err" role="alert" className="mt-1 text-sm text-credit">{m(state.fieldErrors.phone)}</p>}
      </div>
      <div>
        <label htmlFor="password" className="label">{L("পাসওয়ার্ড", "Password")}</label>
        <input id="password" name="password" type="password" autoComplete="current-password" className="input" required />
      </div>
      {state?.error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-credit">{m(state.error)}</p>}
      <button className="btn-primary w-full" disabled={pending}>{pending ? L("অপেক্ষা করুন...", "Please wait...") : "Login"}</button>
    </form>
  );
}
