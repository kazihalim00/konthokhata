import type { Metadata } from "next";
import Link from "next/link";
import { requireShop } from "@/lib/dal";
import { getDashboard } from "@/lib/queries";
import { TrendChart } from "@/components/trend-chart";
import { Avatar, Money, RiskBadge, StatCard } from "@/components/ui";
import { toBanglaDigits } from "@/lib/bangla";
import { formatTimeBn, formatShortDateBn, sameDhakaDay } from "@/lib/time";
import { VoiceEntryCard } from "@/components/voice-entry-card";
import { SpeakButton } from "@/components/speak-button";
import { DemoTour } from "@/components/demo-tour";
import { formatTaka } from "@/lib/bangla";
import { speakable } from "@/lib/summary";

export const metadata: Metadata = { title: "হোম" };

export default async function Dashboard({ searchParams }: PageProps<"/app">) {
  const shop = await requireShop();
  const sp = await searchParams;
  const d = await getDashboard(shop.id);
  const now = new Date();
  const briefing = speakable([
    `আসসালামু আলাইকুম ${shop.ownerName}।`,
    d.todayCredit || d.todayCollected
      ? `আজ এখন পর্যন্ত ${formatTaka(d.todayCredit)} বাকি দিয়েছেন আর ${formatTaka(d.todayCollected)} আদায় হয়েছে।`
      : "আজ এখনো কোনো লেনদেন লেখা হয়নি।",
    `বাজারে মোট পাওনা ${formatTaka(d.totalDue)}।`,
    d.followUps.length
      ? `আজ তাগাদা দেওয়া দরকার ${d.followUps.slice(0, 3).map((c) => c.name).join(", ")}${d.followUps.length > 3 ? " সহ আরও কয়েকজনকে" : "-কে"}।`
      : "কোনো ঝুঁকিপূর্ণ বাকি নেই।",
  ]);

  return (
    <div className="space-y-6">
      <section aria-labelledby="hello" className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 id="hello" className="text-2xl font-bold">
            {sp.welcome ? "স্বাগতম" : "আসসালামু আলাইকুম"}, {shop.ownerName}
          </h1>
          <p className="text-muted">আজকের হিসাব এক নজরে</p>
        </div>
        <SpeakButton text={briefing} label="🔊 আজকের হিসাব শুনুন" />
      </section>

      {shop.isDemo && <DemoTour />}

      <div className="space-y-6 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0">
      <div className="space-y-6">
      <section aria-label="মোট হিসাব" className="grid grid-cols-2 gap-3">
        <div className="card col-span-2 bg-brand p-5 text-white">
          <p className="text-rose-100">বাজারে মোট পাওনা</p>
          <p className="mt-1 text-4xl font-bold tabular-nums">
            <Money amount={d.totalDue} />
          </p>
          <p className="mt-1 text-rose-100">{toBanglaDigits(d.customersWithDue)} জন কাস্টমারের কাছে</p>
        </div>
        <StatCard label="আজ বাকি দিয়েছেন" value={<Money amount={d.todayCredit} tone="credit" />} tone="credit" />
        <StatCard label="আজ আদায় হয়েছে" value={<Money amount={d.todayCollected} tone="payment" />} tone="payment" />
        <StatCard label="এই মাসে বাকি" value={<Money amount={d.monthCredit} />} />
        <StatCard label="এই মাসে আদায়" value={<Money amount={d.monthCollected} />} />
      </section>

      <VoiceEntryCard />

      <TrendChart days={d.trend} />
      </div>
      <div className="space-y-6">

      <section aria-labelledby="followups">
        <div className="mb-2 flex items-end justify-between">
          <h2 id="followups" className="text-xl font-bold">আজ যাদের তাগাদা দেওয়া দরকার</h2>
        </div>
        {d.followUps.length === 0 ? (
          <p className="card p-4 text-muted">🎉 কোনো ঝুঁকিপূর্ণ বাকি নেই।</p>
        ) : (
          <ul className="card divide-y divide-line">
            {d.followUps.map((c) => (
              <li key={c.id}>
                <Link href={`/app/customers/${c.id}`} className="flex items-center gap-3 p-4 hover:bg-stone-50">
                  <Avatar name={c.name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{c.name}</p>
                    <p className="truncate text-sm text-muted">{c.risk.reasons[0] ?? ""}</p>
                  </div>
                  <div className="text-right">
                    <Money amount={c.balance} tone="credit" />
                    <div className="mt-0.5">
                      <RiskBadge level={c.risk.level} />
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="recent">
        <div className="mb-2 flex items-end justify-between">
          <h2 id="recent" className="text-xl font-bold">সাম্প্রতিক লেনদেন</h2>
          <Link href="/app/customers" className="text-sm font-medium text-brand underline">সব কাস্টমার</Link>
        </div>
        {d.recent.length === 0 ? (
          <p className="card p-4 text-muted">এখনো কোনো লেনদেন নেই। নিচের 🎙️ বোতাম চেপে প্রথম হিসাব লিখুন।</p>
        ) : (
          <ul className="card divide-y divide-line">
            {d.recent.map((t) => (
              <li key={t.id}>
                <Link href={`/app/customers/${t.customerId}`} className="flex items-center gap-3 p-4 hover:bg-stone-50">
                  <span aria-hidden className={`grid size-10 place-items-center rounded-full text-lg ${t.type === "credit" ? "bg-rose-50 text-credit" : "bg-emerald-50 text-payment"}`}>
                    {t.type === "credit" ? "↑" : "↓"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">
                      {t.customerName}
                      {t.source === "voice" && <span className="ml-1 text-xs text-muted" title="ভয়েসে লেখা">🎙️</span>}
                    </p>
                    <p className="truncate text-sm text-muted">
                      {t.type === "credit" ? "বাকি" : "জমা"} · {sameDhakaDay(t.createdAt, now) ? formatTimeBn(t.createdAt) : formatShortDateBn(t.createdAt)}
                      {t.note ? ` · ${t.note}` : ""}
                    </p>
                  </div>
                  <Money amount={t.amount} tone={t.type} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      </div>
      </div>
    </div>
  );
}
