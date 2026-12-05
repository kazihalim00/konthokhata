"use client";

import { useState, useTransition } from "react";
import { sendAutoNow, setAutoRemind } from "@/app/actions/auto";
import { useI18n } from "./prefs";

const CHANNEL = {
  telegram: ["Telegram", "Telegram"],
  whatsapp: ["WhatsApp (অটো)", "WhatsApp (auto)"],
  sms: ["SMS (অটো)", "SMS (auto)"],
} as const;

export interface AutoHistoryItem {
  id: string;
  when: string;
  channel: keyof typeof CHANNEL;
  status: "sent" | "failed" | "simulated" | "manual";
}

export function AutoRemindCard({
  customerId,
  enabled,
  everyDays,
  channel,
  telegramLinked,
  telegramOptInUrl,
  nextDate,
  history,
  isDemo,
  hasDue,
}: {
  customerId: string;
  enabled: boolean;
  everyDays: number;
  channel: keyof typeof CHANNEL | null;
  telegramLinked: boolean;
  telegramOptInUrl: string | null;
  nextDate: string | null;
  history: AutoHistoryItem[];
  isDemo: boolean;
  hasDue: boolean;
}) {
  const { L, n } = useI18n();
  const [on, setOn] = useState(enabled);
  const [days, setDays] = useState(everyDays);
  const [pending, start] = useTransition();
  const [note, setNote] = useState<string | null>(null);

  function save(nextOn: boolean, nextDays: number) {
    setOn(nextOn);
    setDays(nextDays);
    start(async () => {
      await setAutoRemind(customerId, nextOn, nextDays);
      setNote(nextOn ? L("✓ অটো তাগাদা চালু হয়েছে", "✓ Auto reminders on") : L("অটো তাগাদা বন্ধ", "Auto reminders off"));
    });
  }

  function sendNow() {
    start(async () => {
      const r = await sendAutoNow(customerId);
      setNote(
        r.status === "sent"
          ? L("✓ অটোমেটিক পাঠানো হয়েছে", "✓ Sent automatically")
          : r.status === "simulated"
            ? L("✓ ডেমো: পাঠানো হয়েছে বলে দেখানো হলো (আসল মেসেজ যায়নি)", "✓ Demo: shown as sent (no real message)")
            : r.status === "needsManual"
              ? L("অটো পাঠানোর কোনো চ্যানেল চালু নেই। উপরের WhatsApp বোতাম দিয়ে পাঠান।", "No automatic channel is set up. Use the WhatsApp button above.")
              : L(`পাঠানো যায়নি${r.error ? `: ${r.error}` : ""}`, `Could not send${r.error ? `: ${r.error}` : ""}`),
      );
    });
  }

  const statusLabel = (s: AutoHistoryItem["status"]) =>
    s === "sent" ? L("✓ গেছে", "✓ sent") : s === "simulated" ? L("ডেমো", "demo") : s === "failed" ? L("✗ যায়নি", "✗ failed") : L("হাতে", "manual");

  return (
    <section className="card p-5 print-hide" aria-labelledby="auto-remind">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="auto-remind" className="text-lg font-bold">{L("🤖 অটো তাগাদা", "🤖 Auto reminders")}</h2>
          <p className="mt-1 text-sm text-muted">
            {L("চালু রাখলে বাকি থাকা পর্যন্ত নিজে নিজে ভদ্র মেসেজ যাবে। যেদিন উনি সাধারণত টাকা দেন, সেদিনটাই বেছে নেওয়া হয়।", "While a due remains, a polite message goes out by itself, timed for the days they usually pay.")}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label={L("অটো তাগাদা", "Auto reminders")}
          disabled={pending}
          onClick={() => save(!on, days)}
          className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition ${on ? "bg-brand" : "bg-stone-300"}`}
        >
          <span className={`inline-block h-6 w-6 rounded-full bg-white shadow transition ${on ? "translate-x-7" : "translate-x-1"}`} />
        </button>
      </div>

      {on && (
        <div className="mt-4 space-y-3">
          <fieldset>
            <legend className="label">{L("কতদিন পর পর?", "How often?")}</legend>
            <div className="mt-1 grid grid-cols-4 gap-2">
              {[3, 7, 15, 30].map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={days === d}
                  disabled={pending}
                  onClick={() => save(true, d)}
                  className="btn-outline px-2 text-sm aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-white"
                >
                  {L(`${n(d)} দিন`, `${d} days`)}
                </button>
              ))}
            </div>
          </fieldset>

          <p className="rounded-lg bg-stone-100 p-3 text-sm">
            {channel ? (
              <>
                {L("যাবে:", "Goes by:")} <strong>{L(CHANNEL[channel][0], CHANNEL[channel][1])}</strong>
                {nextDate && hasDue && (
                  <>
                    {" · "}
                    {L("পরের তাগাদা:", "Next:")} <strong>{nextDate}</strong>
                  </>
                )}
                {isDemo && <span className="block text-muted">{L("ডেমো দোকান: আসল মেসেজ যায় না, শুধু দেখানো হয়।", "Demo shop: no real messages are sent.")}</span>}
              </>
            ) : (
              L("অটো পাঠানোর চ্যানেল এখনো চালু নেই। তাগাদার দিন এলে ড্যাশবোর্ডের \"আজকের তাগাদা\" তালিকায় নাম আসবে, এক চাপে WhatsApp-এ পাঠাতে পারবেন।", "No automatic channel yet. On reminder days this customer appears in the dashboard's \"Today's reminders\" list for one-tap WhatsApp.")
            )}
          </p>

          {hasDue && (
            <button type="button" onClick={sendNow} disabled={pending} className="btn-outline w-full">
              {pending ? L("পাঠানো হচ্ছে…", "Sending…") : L("এখনই অটো পাঠান", "Send automatically now")}
            </button>
          )}
        </div>
      )}

      {telegramOptInUrl && (
        <div className="mt-4 rounded-lg border border-line p-3 text-sm">
          {telegramLinked ? (
            <p>✅ {L("কাস্টমার Telegram-এ নোটিফিকেশন চালু করেছেন। মেসেজ ফ্রি-তে নিজে নিজে যাবে।", "Customer turned on Telegram alerts. Messages go automatically, free.")}</p>
          ) : (
            <p>
              📲 {L("কাস্টমারকে এই লিংকটা পাঠান। উনি একবার চাপলেই Telegram-এ ফ্রি অটো মেসেজ পাবেন:", "Send this link to the customer. One tap and they get free automatic Telegram messages:")}{" "}
              <a className="break-all font-semibold text-brand underline" href={telegramOptInUrl} target="_blank" rel="noopener noreferrer">
                {telegramOptInUrl}
              </a>
            </p>
          )}
        </div>
      )}

      {history.length > 0 && (
        <div className="mt-4">
          <h3 className="text-sm font-semibold">{L("অটো তাগাদার ইতিহাস", "Auto reminder history")}</h3>
          <ul className="mt-1 divide-y divide-line text-sm">
            {history.map((h) => (
              <li key={h.id} className="flex justify-between py-1.5">
                <span>{h.when} · {L(CHANNEL[h.channel][0], CHANNEL[h.channel][1])}</span>
                <span className={h.status === "failed" ? "text-red-700" : "text-muted"}>{statusLabel(h.status)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {note && <p role="status" className="mt-3 text-sm font-semibold">{note}</p>}
    </section>
  );
}
