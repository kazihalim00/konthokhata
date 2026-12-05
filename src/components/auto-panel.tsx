"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { runMyAutoReminders, type RunSummary } from "@/app/actions/auto";
import { logReminder } from "@/app/actions/ledger";
import { whatsappLink } from "@/lib/reminder";
import { useI18n } from "./prefs";

export interface QueueItem {
  id: string;
  name: string;
  balance: number;
  phone: string | null;
  text: string;
}

export function AutoPanel({ enabled, sentToday, queue }: { enabled: number; sentToday: number; queue: QueueItem[] }) {
  const { L, n, taka } = useI18n();
  const [pending, start] = useTransition();
  const [result, setResult] = useState<RunSummary | null>(null);
  const [done, setDone] = useState<Set<string>>(new Set());

  return (
    <section aria-labelledby="auto-panel" className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="auto-panel" className="text-xl font-bold">{L("🤖 অটো তাগাদা", "🤖 Auto reminders")}</h2>
          <p className="mt-1 text-sm text-muted">
            {enabled
              ? L(`${n(enabled)} জনের জন্য চালু · আজ নিজে নিজে গেছে ${n(sentToday)}টি`, `On for ${enabled} customers · ${sentToday} sent automatically today`)
              : L("কাস্টমারের পাতায় গিয়ে \"অটো তাগাদা\" চালু করুন। প্রতিদিন সকাল ১০টায় নিজে নিজে চেক হয়।", "Turn on \"Auto reminders\" on a customer's page. It runs every day at 10 AM.")}
          </p>
        </div>
        {enabled > 0 && (
          <button
            type="button"
            disabled={pending}
            onClick={() => start(async () => setResult(await runMyAutoReminders()))}
            className="btn-outline shrink-0 text-sm"
          >
            {pending ? L("চেক হচ্ছে…", "Checking…") : L("এখনই চেক করুন", "Check now")}
          </button>
        )}
      </div>

      {result && (
        <p role="status" className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">
          {result.sent + result.needsManual + result.failed === 0
            ? L("আজ কারো তাগাদার দিন নয়। সব ঠিক আছে।", "Nobody is due for a reminder today.")
            : L(
                `${n(result.sent)}টি অটো পাঠানো হয়েছে${result.needsManual ? `, ${n(result.needsManual)}টি নিচে হাতে পাঠাতে হবে` : ""}${result.failed ? `, ${n(result.failed)}টি যায়নি` : ""}।`,
                `${result.sent} sent automatically${result.needsManual ? `, ${result.needsManual} to send by hand below` : ""}${result.failed ? `, ${result.failed} failed` : ""}.`,
              )}
        </p>
      )}

      {queue.length > 0 && (
        <>
          <h3 className="mt-4 font-semibold">{L("আজ এক চাপে পাঠান", "Send today in one tap")}</h3>
          <ul className="mt-1 divide-y divide-line">
            {queue.map((q) => (
              <li key={q.id} className="flex items-center gap-3 py-2.5">
                <Link href={`/app/customers/${q.id}`} className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{q.name}</p>
                  <p className="text-sm text-muted">{taka(q.balance)}</p>
                </Link>
                {done.has(q.id) ? (
                  <span className="text-sm font-semibold text-emerald-700">✓ {L("পাঠানো", "Sent")}</span>
                ) : q.phone ? (
                  <a
                    href={whatsappLink(q.phone, q.text)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      logReminder(q.id, "whatsapp", q.balance);
                      setDone((s) => new Set(s).add(q.id));
                    }}
                    className="btn bg-[#075E54] px-3 py-2 text-sm text-white hover:bg-[#054d45]"
                  >
                    WhatsApp
                  </a>
                ) : (
                  <Link href={`/app/customers/${q.id}`} className="text-sm text-brand underline">{L("নম্বর দিন", "Add number")}</Link>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
