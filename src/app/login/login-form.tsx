"use client";

import { useActionState } from "react";
import { login } from "../actions/auth";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="mt-4 space-y-4" noValidate>
      <div>
        <label htmlFor="phone" className="label">মোবাইল নম্বর</label>
        <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" className="input" required aria-describedby="phone-err" />
        {state?.fieldErrors?.phone && <p id="phone-err" role="alert" className="mt-1 text-sm text-credit">{state.fieldErrors.phone}</p>}
      </div>
      <div>
        <label htmlFor="password" className="label">পাসওয়ার্ড</label>
        <input id="password" name="password" type="password" autoComplete="current-password" className="input" required />
      </div>
      {state?.error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-credit">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>{pending ? "অপেক্ষা করুন..." : "লগইন"}</button>
    </form>
  );
}
