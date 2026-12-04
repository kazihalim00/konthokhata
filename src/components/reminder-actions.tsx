"use client";

import { useState } from "react";
import { logReminder } from "@/app/actions/ledger";
import { smsLink, whatsappLink } from "@/lib/reminder";
import { useI18n } from "./prefs";

export function ReminderActions({
  customerId,
  phone,
  text,
  balance,
  statementUrl,
  lastReminder,
}: {
  customerId: string;
  phone: string | null;
  text: string;
  balance: number;
  statementUrl: string;
  lastReminder: string | null;
}) {
  const [msg, setMsg] = useState(text);
  const [copied, setCopied] = useState<string | null>(null);
  const { L } = useI18n();

  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      setCopied(null);
    }
  }

  return (
    <div className="mt-3 space-y-3">
      <label htmlFor="reminder-text" className="label">{L("মেসেজ (চাইলে বদলাতে পারেন)", "Message (in Bangla for the customer, edit if you like)")}</label>
      <textarea id="reminder-text" value={msg} onChange={(e) => setMsg(e.target.value)} rows={5} className="w-full rounded-xl border border-stone-300 bg-surface p-3" />
      {phone ? (
        <div className="grid grid-cols-2 gap-2">
          <a
            href={whatsappLink(phone, msg)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => logReminder(customerId, "whatsapp", balance)}
            className="btn bg-[#075E54] text-white hover:bg-[#054d45]"
          >
            {L("WhatsApp-এ পাঠান", "Send on WhatsApp")}
          </a>
          <a href={smsLink(phone, msg)} onClick={() => logReminder(customerId, "sms", balance)} className="btn-outline">
            {L("SMS পাঠান", "Send SMS")}
          </a>
        </div>
      ) : (
        <p className="rounded-lg bg-amber-50 p-3 text-amber-900">{L("রিমাইন্ডার পাঠাতে নিচে কাস্টমারের মোবাইল নম্বর যোগ করুন।", "Add the customer's mobile number below to send reminders.")}</p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => copy(msg, "msg")} className="btn-outline text-sm">{copied === "msg" ? L("✓ কপি হয়েছে", "✓ Copied") : L("মেসেজ কপি", "Copy message")}</button>
        <button type="button" onClick={() => copy(statementUrl, "link")} className="btn-outline text-sm">{copied === "link" ? L("✓ কপি হয়েছে", "✓ Copied") : L("🔗 হিসাবের লিংক কপি", "🔗 Copy statement link")}</button>
      </div>
      {lastReminder && <p className="text-sm text-muted">{L("শেষ তাগাদা:", "Last reminder:")} {lastReminder}</p>}
    </div>
  );
}
