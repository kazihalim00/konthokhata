"use client";

import { useState, useTransition } from "react";
import { removeSmsGateway, saveSmsGateway, testSmsGateway } from "@/app/actions/auto";
import { useI18n } from "./prefs";

export function PhoneSmsForm({ connectedUser, isDemo }: { connectedUser: string | null; isDemo: boolean }) {
  const { L } = useI18n();
  const [app, setApp] = useState<"traccar" | "smsgate">("traccar");
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (connectedUser)
    return (
      <div className="space-y-2">
        <p className="rounded-lg bg-emerald-50 p-3 text-emerald-900">
          ✓ {L("আপনার ফোন যুক্ত আছে", "Your phone is connected")} ({connectedUser === "traccar" ? "Traccar SMS Gateway" : connectedUser}). {L("অটো তাগাদা আপনার সিম থেকে SMS হয়ে যাবে।", "Auto reminders go out as SMS from your SIM.")}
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
      <div role="group" aria-label={L("কোন অ্যাপ?", "Which app?")} className="grid grid-cols-2 overflow-hidden rounded-xl border border-line text-sm">
        <button type="button" aria-pressed={app === "traccar"} onClick={() => setApp("traccar")} className="px-3 py-2 aria-pressed:bg-brand aria-pressed:text-white">
          Traccar SMS Gateway <span className="block text-xs">{L("(Play Store, সহজ)", "(Play Store, easy)")}</span>
        </button>
        <button type="button" aria-pressed={app === "smsgate"} onClick={() => setApp("smsgate")} className="px-3 py-2 aria-pressed:bg-brand aria-pressed:text-white">
          SMS Gateway for Android <span className="block text-xs">{L("(APK ফাইল)", "(APK file)")}</span>
        </button>
      </div>
      {app === "traccar" ? (
        <ol className="list-decimal space-y-1 pl-5 text-sm text-muted">
          <li>
            {L("Play Store থেকে", "Install")}{" "}
            <a className="font-semibold text-brand underline" href="https://play.google.com/store/apps/details?id=org.traccar.gateway" target="_blank" rel="noopener noreferrer">Traccar SMS Gateway</a>{" "}
            {L("ইনস্টল করুন (ফ্রি)।", "from Play Store (free).")}
          </li>
          <li>{L("অ্যাপ খুলে SMS পাঠানোর অনুমতি দিন।", "Open it and allow sending SMS.")}</li>
          <li>{L("অ্যাপে “Cloud token” দেখাবে। সেটা কপি করে নিচে বসান।", "It shows a “Cloud token”. Copy it below.")}</li>
        </ol>
      ) : (
        <ol className="list-decimal space-y-1 pl-5 text-sm text-muted">
          <li>{L("sms-gate.app থেকে APK নামিয়ে ইনস্টল করুন (ফোনে “Unknown apps” অনুমতি লাগবে)।", "Download the APK from sms-gate.app and install it (allow “Unknown apps”).")}</li>
          <li>{L("অ্যাপে “Cloud server” চালু করে Online করুন।", "In the app turn on “Cloud server” and go Online.")}</li>
          <li>{L("অ্যাপের Home-এ দেখানো Username আর Password নিচে লিখুন।", "Enter the Username and Password shown on the app's Home screen below.")}</li>
        </ol>
      )}
      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await saveSmsGateway(app === "traccar" ? "traccar" : user, pass);
            setMsg(r.ok ? null : r.error === "demo" ? L("ডেমো দোকানে এটা বন্ধ।", "Not available in the demo shop.") : L("ঘরগুলো পূরণ করুন।", "Fill in the fields."));
            if (r.ok) setPass("");
          });
        }}
      >
        {app === "smsgate" && (
          <>
            <label htmlFor="gw-user" className="label">Username</label>
            <input id="gw-user" autoComplete="off" value={user} onChange={(e) => setUser(e.target.value)} className="w-full rounded-xl border border-stone-300 bg-surface p-3" />
          </>
        )}
        <label htmlFor="gw-pass" className="label">{app === "traccar" ? "Cloud token" : "Password"}</label>
        <input id="gw-pass" type="password" autoComplete="off" value={pass} onChange={(e) => setPass(e.target.value)} className="w-full rounded-xl border border-stone-300 bg-surface p-3" />
        <button disabled={pending || isDemo} aria-describedby={isDemo ? "gw-demo" : undefined} className="btn-primary w-full">{L("ফোন যুক্ত করুন", "Connect phone")}</button>
        {isDemo && (
          <p id="gw-demo" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            {L("ডেমো দোকানে এটা বন্ধ, কারণ সবাই এই অ্যাকাউন্ট ব্যবহার করে। নিজের নম্বর দিয়ে নতুন অ্যাকাউন্ট খুলে চালু করুন।", "Off in the demo shop because everyone shares it. Create your own account to turn it on.")}
          </p>
        )}
      </form>
      {msg && <p role="status" className="text-sm text-amber-900">{msg}</p>}
      <p className="text-xs text-muted">{L("পাসওয়ার্ড এনক্রিপ্ট করে রাখা হয়। SMS-এর খরচ আপনার সিমের প্যাক থেকে যায়।", "The password is stored encrypted. SMS cost comes from your SIM's pack.")}</p>
    </div>
  );
}
