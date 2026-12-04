import type { Metadata } from "next";
import { requireShop } from "@/lib/dal";
import { SettingsForm } from "@/components/settings-form";
import { VoiceSettings } from "@/components/voice-settings";
import { logout } from "@/app/actions/auth";

export const metadata: Metadata = { title: "সেটিংস" };

export default async function SettingsPage() {
  const shop = await requireShop();
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-2xl font-bold">সেটিংস</h1>
      <div className="card p-5">
        <SettingsForm shop={{ name: shop.name, ownerName: shop.ownerName, bkashNumber: shop.bkashNumber }} />
      </div>
      <VoiceSettings />
      <div className="card space-y-2 p-5">
        <h2 className="text-lg font-bold">📱 মোবাইলে অ্যাপ হিসেবে রাখুন</h2>
        <p className="text-muted">Chrome-এর মেনু (⋮) থেকে &ldquo;Add to Home screen&rdquo; চাপুন। তারপর অ্যাপের মতো এক চাপে খুলবে, দুর্বল নেটেও।</p>
      </div>
      <div className="card space-y-2 p-5">
        <h2 className="text-lg font-bold">⌨️ শর্টকাট</h2>
        <p className="text-muted">কম্পিউটারে <kbd className="rounded border bg-stone-100 px-1.5">v</kbd> চাপলে ভয়েস এন্ট্রি খুলবে।</p>
      </div>
      <form action={logout}>
        <button className="btn-outline w-full">লগআউট</button>
      </form>
    </div>
  );
}
