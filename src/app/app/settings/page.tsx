import type { Metadata } from "next";
import { requireShop } from "@/lib/dal";
import { SettingsForm } from "@/components/settings-form";
import { VoiceSettings } from "@/components/voice-settings";
import { logout } from "@/app/actions/auth";
import { getPrefs } from "@/lib/i18n-server";
import { LangToggle, TextSizeToggle, ThemePicker } from "@/components/prefs";

export async function generateMetadata(): Promise<Metadata> {
  const { L } = await getPrefs();
  return { title: L("সেটিংস", "Settings") };
}

export default async function SettingsPage() {
  const shop = await requireShop();
  const { L } = await getPrefs();
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-2xl font-bold">{L("সেটিংস", "Settings")}</h1>
      <section className="card space-y-4 p-5" aria-labelledby="look">
        <h2 id="look" className="text-lg font-bold">{L("🎨 ভাষা, লেখার আকার আর থিম", "🎨 Language, text size and theme")}</h2>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-muted">{L("অ্যাপের ভাষা: বাংলা", "App language: English")}</p>
          <LangToggle />
        </div>
        <TextSizeToggle />
        <ThemePicker />
      </section>
      <div className="card p-5">
        <SettingsForm shop={{ name: shop.name, ownerName: shop.ownerName, bkashNumber: shop.bkashNumber }} />
      </div>
      <VoiceSettings />
      <section className="card space-y-3 p-5" aria-labelledby="backup">
        <h2 id="backup" className="text-lg font-bold">{L("📥 খাতার ব্যাকআপ (Excel)", "📥 Ledger backup (Excel)")}</h2>
        <p className="text-muted">{L("পুরো হিসাব নিজের ফোন বা কম্পিউটারে রেখে দিন। ফাইলটা Excel বা Google Sheets-এ খোলে।", "Keep a copy of your whole ledger. The file opens in Excel or Google Sheets.")}</p>
        <div className="grid gap-2 sm:grid-cols-2">
          <a href="/api/export?type=transactions" className="btn-outline" download>{L("সব লেনদেন নামান", "Download all transactions")}</a>
          <a href="/api/export?type=customers" className="btn-outline" download>{L("কাস্টমারের তালিকা নামান", "Download customer list")}</a>
        </div>
      </section>
      <div className="card space-y-2 p-5">
        <h2 className="text-lg font-bold">{L("📱 মোবাইলে অ্যাপ হিসেবে রাখুন", "📱 Install on your phone")}</h2>
        <p className="text-muted">{L("Chrome-এর মেনু (⋮) থেকে “Add to Home screen” চাপুন। তারপর অ্যাপের মতো এক চাপে খুলবে, দুর্বল নেটেও।", "In Chrome's menu (⋮) tap “Add to Home screen”. It then opens like an app in one tap, even on a weak network.")}</p>
      </div>
      <div className="card space-y-2 p-5">
        <h2 className="text-lg font-bold">{L("⌨️ শর্টকাট", "⌨️ Shortcut")}</h2>
        <p className="text-muted">{L("কম্পিউটারে", "On a computer press")} <kbd className="rounded border bg-stone-100 px-1.5">v</kbd> {L("চাপলে ভয়েস এন্ট্রি খুলবে।", "to open voice entry.")}</p>
      </div>
      <form action={logout}>
        <button className="btn-outline w-full">Logout</button>
      </form>
    </div>
  );
}
