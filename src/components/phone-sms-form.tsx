"use client";

import { useState, useTransition } from "react";
import { removeSmsGateway, saveSmsGateway, testSmsGateway } from "@/app/actions/auto";
import { useI18n } from "./prefs";

export function PhoneSmsForm({ connectedUser, isDemo }: { connectedUser: string | null; isDemo: boolean }) {
  const { L } = useI18n();
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (connectedUser)
    return (
      <div className="space-y-2">
        <p className="rounded-lg bg-emerald-50 p-3 text-emerald-900">
          ✓ {L("আপনার ফোন যুক্ত আছে", "Your phone is connected")} ({connectedUser}). {L("অটো তাগাদা আপনার সিম থেকে SMS হয়ে যাবে।", "Auto reminders go out as SMS from your SIM.")}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={pending}
            className="btn-outline text-sm"
            onClick={() =>
              start(async () => {
                const r = await testSmsGateway();
                setMsg(r.ok ? L("✓ টেস্ট SMS আপনার নম্বরে পাঠানো হয়েছে", "✓ Test SMS sent to your number") : L(`যায়নি: ${r.error}`, `Failed: ${r.error}`));
              })
            }
          >
            {L("টেস্ট SMS পাঠান", "Send a test SMS")}
          </button>
          <button type="button" disabled={pending} className="btn-outline text-sm" onClick={() => start(() => removeSmsGateway())}>
            {L("ফোন সরিয়ে দিন", "Disconnect phone")}
          </button>
        </div>
        {msg && <p role="status" className="text-sm">{msg}</p>}
      </div>
    );

  return (
    <div className="space-y-3">
      <ol className="list-decimal space-y-1 pl-5 text-sm text-muted">
        <li>{L("দোকানের Android ফোনে “SMS Gateway for Android” অ্যাপ (sms-gate.app, ফ্রি) ইনস্টল করুন।", "Install the free “SMS Gateway for Android” app (sms-gate.app) on the shop's Android phone.")}</li>
        <li>{L("অ্যাপে “Cloud server” চালু করে Online করুন।", "In the app turn on “Cloud server” and go Online.")}</li>
        <li>{L("অ্যাপের Home-এ দেখানো Username আর Password নিচে লিখুন।", "Enter the Username and Password shown on the app's Home screen below.")}</li>
      </ol>
      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await saveSmsGateway(user, pass);
            setMsg(r.ok ? null : r.error === "demo" ? L("ডেমো দোকানে এটা বন্ধ।", "Not available in the demo shop.") : L("দুটো ঘরই পূরণ করুন।", "Fill in both fields."));
            if (r.ok) setPass("");
          });
        }}
      >
        <label htmlFor="gw-user" className="label">Username</label>
        <input id="gw-user" autoComplete="off" value={user} onChange={(e) => setUser(e.target.value)} className="w-full rounded-xl border border-stone-300 bg-surface p-3" />
        <label htmlFor="gw-pass" className="label">Password</label>
        <input id="gw-pass" type="password" autoComplete="off" value={pass} onChange={(e) => setPass(e.target.value)} className="w-full rounded-xl border border-stone-300 bg-surface p-3" />
        <button disabled={pending || isDemo} className="btn-primary w-full">{L("ফোন যুক্ত করুন", "Connect phone")}</button>
      </form>
      {msg && <p role="status" className="text-sm text-amber-900">{msg}</p>}
      <p className="text-xs text-muted">{L("পাসওয়ার্ড এনক্রিপ্ট করে রাখা হয়। SMS-এর খরচ আপনার সিমের প্যাক থেকে যায়।", "The password is stored encrypted. SMS cost comes from your SIM's pack.")}</p>
    </div>
  );
}
