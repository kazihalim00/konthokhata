"use client";

import { useState } from "react";
import { logReminder } from "@/app/actions/ledger";
import { smsLink, whatsappLink } from "@/lib/reminder";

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
      <label htmlFor="reminder-text" className="label">মেসেজ (চাইলে বদলাতে পারেন)</label>
      <textarea id="reminder-text" value={msg} onChange={(e) => setMsg(e.target.value)} rows={5} className="w-full rounded-xl border border-stone-300 bg-white p-3" />
      {phone ? (
        <div className="grid grid-cols-2 gap-2">
          <a
            href={whatsappLink(phone, msg)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => logReminder(customerId, "whatsapp", balance)}
            className="btn bg-[#128C7E] text-white hover:bg-[#0e6f64]"
          >
            WhatsApp-এ পাঠান
          </a>
          <a href={smsLink(phone, msg)} onClick={() => logReminder(customerId, "sms", balance)} className="btn-outline">
            SMS পাঠান
          </a>
        </div>
      ) : (
        <p className="rounded-lg bg-amber-50 p-3 text-amber-900">রিমাইন্ডার পাঠাতে নিচে কাস্টমারের মোবাইল নম্বর যোগ করুন।</p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => copy(msg, "msg")} className="btn-outline text-sm">{copied === "msg" ? "✓ কপি হয়েছে" : "মেসেজ কপি"}</button>
        <button type="button" onClick={() => copy(statementUrl, "link")} className="btn-outline text-sm">{copied === "link" ? "✓ কপি হয়েছে" : "🔗 হিসাবের লিংক কপি"}</button>
      </div>
      {lastReminder && <p className="text-sm text-muted">শেষ তাগাদা: {lastReminder}</p>}
    </div>
  );
}
