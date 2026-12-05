import type { Metadata } from "next";
import { requireShop } from "@/lib/dal";
import { SettingsForm } from "@/components/settings-form";
import { VoiceSettings } from "@/components/voice-settings";
import { logout } from "@/app/actions/auth";
import { getPrefs } from "@/lib/i18n-server";
import { LangToggle, LogoPicker, TextSizeToggle, ThemePicker } from "@/components/prefs";
import { channelsConfigured } from "@/lib/notify";
import { ConnectTelegramButton } from "@/components/connect-telegram";
import { PhoneSmsForm } from "@/components/phone-sms-form";
import type { Shop } from "@/db/schema";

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
        <LogoPicker />
      </section>
      <div className="card p-5">
        <SettingsForm shop={{ name: shop.name, ownerName: shop.ownerName, bkashNumber: shop.bkashNumber }} />
      </div>
      <VoiceSettings />
      <AutoChannels shop={shop} />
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

async function AutoChannels({ shop }: { shop: Shop }) {
  const { L } = await getPrefs();
  const on = channelsConfigured();
  const rows: [string, boolean, string, string][] = [
    [L("📱 আমার ফোনের SMS", "📱 SMS from my phone"), !!(shop.smsGatewayUser && shop.smsGatewayPassEnc), "প্রায় ফ্রি। আপনার Android ফোনের সিম থেকে নিজে নিজে SMS যায়। নিচে সেটআপ করুন।", "Almost free. SMS goes out from your own Android phone's SIM. Set it up below."],
    ["Telegram", on.telegram, "ফ্রি। কাস্টমার হিসাবের লিংক থেকে একবার চাপ দিলেই অটো মেসেজ পান।", "Free. The customer taps once on their statement link to get automatic messages."],
    ["WhatsApp (Cloud API)", on.whatsapp, "Meta Business অ্যাকাউন্ট আর অনুমোদিত টেমপ্লেট লাগে। প্রতি মেসেজে Meta-র চার্জ আছে।", "Needs a Meta Business account and an approved template. Meta charges per message."],
    ["SMS", on.sms, "যেকোনো বাংলাদেশি বাল্ক SMS গেটওয়ে (বিকাশে রিচার্জ করা যায়)।", "Any Bangladeshi bulk SMS gateway (top up with bKash)."],
  ];
  return (
    <section className="card space-y-3 p-5" aria-labelledby="auto-ch">
      <h2 id="auto-ch" className="text-lg font-bold">{L("🤖 অটো তাগাদার চ্যানেল", "🤖 Auto reminder channels")}</h2>
      <p className="text-muted">
        {L("প্রতিদিন সকাল ১০টায় অ্যাপ নিজে দেখে কার তাগাদার দিন এসেছে, আর চালু থাকা চ্যানেলে মেসেজ পাঠায়। কোনো চ্যানেল চালু না থাকলে ড্যাশবোর্ডে এক চাপের WhatsApp তালিকা আসে।", "Every day at 10 AM the app checks who is due and messages them on the channels that are on. With none on, the dashboard shows a one-tap WhatsApp list.")}
      </p>
      <ul className="divide-y divide-line">
        {rows.map(([name, ok, bn, en]) => (
          <li key={name} className="flex items-start justify-between gap-3 py-2">
            <div>
              <p className="font-semibold">{name}</p>
              <p className="text-sm text-muted">{L(bn, en)}</p>
            </div>
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-sm font-semibold ${ok ? "bg-emerald-100 text-emerald-900" : "bg-stone-100 text-stone-700"}`}>
              {ok ? L("চালু", "On") : L("বন্ধ", "Off")}
            </span>
          </li>
        ))}
      </ul>
      {on.telegram && <ConnectTelegramButton />}
      {shop.smsGatewayUser ? (
        <PhoneSmsForm connectedUser={shop.smsGatewayUser} isDemo={shop.isDemo} />
      ) : (
        <details className="rounded-xl border border-line p-3">
          <summary className="cursor-pointer font-semibold">{L("📱 নিজের ফোন দিয়ে অটো SMS চালু করুন", "📱 Turn on auto SMS from your own phone")}</summary>
          <div className="mt-3">
            <PhoneSmsForm connectedUser={null} isDemo={shop.isDemo} />
          </div>
        </details>
      )}
    </section>
  );
}
