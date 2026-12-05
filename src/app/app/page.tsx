import type { Metadata } from "next";
import Link from "next/link";
import { requireShop } from "@/lib/dal";
import { getDashboard, getPendingClaims } from "@/lib/queries";
import { ClaimsPanel } from "@/components/claims-panel";
import { TrendChart } from "@/components/trend-chart";
import { Avatar, Money, RiskBadge, StatCard } from "@/components/ui";
import { formatTimeBn, formatShortDateBn, sameDhakaDay } from "@/lib/time";
import { VoiceEntryCard } from "@/components/voice-entry-card";
import { SpeakButton } from "@/components/speak-button";
import { DemoTour } from "@/components/demo-tour";
import { QuickActions } from "@/components/quick-entry";
import { describePattern } from "@/lib/payday";
import { getPrefs } from "@/lib/i18n-server";
import { speakable } from "@/lib/summary";
import { AutoPanel } from "@/components/auto-panel";
import { buildReminderText } from "@/lib/reminder";
import { getOrigin } from "@/lib/origin";

export async function generateMetadata(): Promise<Metadata> {
  const { L } = await getPrefs();
  return { title: L("হোম", "Home") };
}

export default async function Dashboard({ searchParams }: PageProps<"/app">) {
  const shop = await requireShop();
  const sp = await searchParams;
  const claims = await getPendingClaims(shop.id);
  const d = await getDashboard(shop.id, { hasPhoneGateway: !!(shop.smsGatewayUser && shop.smsGatewayPassEnc) });
  const now = new Date();
  const { L, n, taka: formatTaka, lang } = await getPrefs();
  const origin = await getOrigin();
  const names = d.followUps.slice(0, 3).map((c) => c.name).join(", ");
  const briefing = speakable([
    L(`আসসালামু আলাইকুম ${shop.ownerName}।`, `Hello ${shop.ownerName}.`),
    d.todayCredit || d.todayCollected
      ? L(`আজ এখন পর্যন্ত ${formatTaka(d.todayCredit)} বাকি দিয়েছেন আর ${formatTaka(d.todayCollected)} আদায় হয়েছে।`, `Today so far you gave ${formatTaka(d.todayCredit)} on credit and collected ${formatTaka(d.todayCollected)}.`)
      : L("আজ এখনো কোনো লেনদেন লেখা হয়নি।", "No transactions recorded today yet."),
    L(`বাজারে মোট পাওনা ${formatTaka(d.totalDue)}।`, `Customers owe you ${formatTaka(d.totalDue)} in total.`),
    d.followUps.length
      ? L(`আজ তাগাদা দেওয়া দরকার ${names}${d.followUps.length > 3 ? " সহ আরও কয়েকজনকে" : "-কে"}।`, `Follow up today with ${names}${d.followUps.length > 3 ? " and a few others" : ""}.`)
      : L("কোনো ঝুঁকিপূর্ণ বাকি নেই।", "No risky dues."),
  ]);

  return (
    <div className="space-y-6">
      <section aria-labelledby="hello" className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 id="hello" className="text-2xl font-bold">
            {sp.welcome ? L("স্বাগতম", "Welcome") : L("আসসালামু আলাইকুম", "Hello")}, {shop.ownerName}
          </h1>
          <p className="text-muted">{L("আজকের হিসাব এক নজরে", "Today at a glance")}</p>
        </div>
        <SpeakButton text={briefing} label={L("🔊 আজকের হিসাব শুনুন", "🔊 Hear today's summary")} />
      </section>

      <QuickActions />

      <ClaimsPanel claims={claims} />

      {shop.isDemo && <DemoTour />}

      {!shop.isDemo && d.customerCount === 0 && (
        <section aria-labelledby="start" className="card border-2 border-emerald-200 bg-emerald-50 p-5">
          <h2 id="start" className="text-xl font-bold">{L("👋 শুরু করুন, মাত্র ৩ ধাপ", "👋 Get started in 3 steps")}</h2>
          <ol className="mt-3 space-y-3 text-lg">
            <li>{L("১. উপরের লাল “বাকি দিলাম” চাপুন, অথবা 🎙️ চেপে বলুন: “করিম ৫০০ টাকা বাকি নিল”", "1. Tap the red “Gave credit” above, or tap 🎙️ and say: “করিম ৫০০ টাকা বাকি নিল”")}</li>
            <li>{L("২. টাকা পেলে সবুজ “জমা পেলাম” চাপুন", "2. When you get paid, tap the green “Got payment”")}</li>
            <li>{L("৩. কাস্টমারের পাতা থেকে এক চাপে WhatsApp-এ তাগাদা পাঠান", "3. Send a WhatsApp reminder from the customer's page in one tap")}</li>
          </ol>
          <Link href="/app/import" className="btn-outline mt-4 w-full bg-surface">{L("📷 পুরনো কাগজের খাতা আছে? ছবি তুলে এক চাপে তুলে ফেলুন", "📷 Have a paper khata? Photograph it and import in one tap")}</Link>
          <p className="mt-3 text-muted">{L("কোথাও আটকে গেলে উপরের ❓ চাপুন।", "Stuck? Tap ❓ at the top.")}</p>
        </section>
      )}

      <div className="space-y-6 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0">
      <div className="space-y-6">
      <section aria-label={L("মোট হিসাব", "Totals")} className="grid grid-cols-2 gap-3">
        <div className="card col-span-2 bg-brand p-5 text-white">
          <p className="text-white">{L("বাজারে মোট পাওনা", "Total receivable")}</p>
          <p className="mt-1 text-4xl font-bold tabular-nums">
            <Money amount={d.totalDue} />
          </p>
          <p className="mt-1 text-white">{L(`${n(d.customersWithDue)} জন কাস্টমারের কাছে`, `from ${d.customersWithDue} customers`)}</p>
        </div>
        <StatCard label={L("আজ বাকি দিয়েছেন", "Credit given today")} value={<Money amount={d.todayCredit} tone="credit" />} tone="credit" />
        <StatCard label={L("আজ আদায় হয়েছে", "Collected today")} value={<Money amount={d.todayCollected} tone="payment" />} tone="payment" />
        <StatCard label={L("এই মাসে বাকি", "Credit this month")} value={<Money amount={d.monthCredit} />} />
        <StatCard label={L("এই মাসে আদায়", "Collected this month")} value={<Money amount={d.monthCollected} />} />
      </section>

      <VoiceEntryCard />

      <TrendChart days={d.trend} />
      </div>
      <div className="space-y-6">

      <AutoPanel
        enabled={d.auto.enabled}
        sentToday={d.auto.sentToday}
        queue={d.auto.queue.map((c) => ({
          id: c.id,
          name: c.name,
          balance: c.balance,
          phone: c.phone,
          text: buildReminderText({ customerName: c.name, shopName: shop.name, balance: c.balance, bkashNumber: shop.bkashNumber, statementUrl: `${origin}/k/${c.shareToken}` }),
        }))}
      />

      {d.goodDayToAsk.length > 0 && (
        <section aria-labelledby="goodday" className="card border-2 border-emerald-200 p-5">
          <h2 id="goodday" className="text-xl font-bold">{L("📅 আজ এঁদের কাছে চাওয়ার ভালো দিন", "📅 Good day to ask these customers")}</h2>
          <p className="mt-1 text-sm text-muted">{L("আগের জমার হিসাব দেখে বলা: এই সময়েই সাধারণত টাকা দেন।", "Based on their past payments: this is when they usually pay.")}</p>
          <ul className="mt-3 divide-y divide-line">
            {d.goodDayToAsk.map((c) => (
              <li key={c.id}>
                <Link href={`/app/customers/${c.id}`} className="flex items-center gap-3 py-3 hover:bg-stone-50">
                  <Avatar name={c.name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{c.name}</p>
                    <p className="text-sm text-muted">{describePattern(c.payPattern!, lang, n)}</p>
                  </div>
                  <Money amount={c.balance} tone="credit" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="followups">
        <div className="mb-2 flex items-end justify-between">
          <h2 id="followups" className="text-xl font-bold">{L("আজ যাদের তাগাদা দেওয়া দরকার", "Follow up today")}</h2>
        </div>
        {d.followUps.length === 0 ? (
          <p className="card p-4 text-muted">{L("🎉 কোনো ঝুঁকিপূর্ণ বাকি নেই।", "🎉 No risky dues.")}</p>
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
          <h2 id="recent" className="text-xl font-bold">{L("সাম্প্রতিক লেনদেন", "Recent transactions")}</h2>
          <Link href="/app/customers" className="text-sm font-medium text-brand underline">{L("সব কাস্টমার", "All customers")}</Link>
        </div>
        {d.recent.length === 0 ? (
          <p className="card p-4 text-muted">{L("এখনো কোনো লেনদেন নেই। নিচের 🎙️ বোতাম চেপে প্রথম হিসাব লিখুন।", "No transactions yet. Tap the 🎙️ button to record your first entry.")}</p>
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
                      {t.source === "voice" && <span className="ml-1 text-xs text-muted" title={L("ভয়েসে লেখা", "Recorded by voice")}>🎙️</span>}
                    </p>
                    <p className="truncate text-sm text-muted">
                      {t.type === "credit" ? L("বাকি", "Credit") : L("জমা", "Payment")} · {sameDhakaDay(t.createdAt, now) ? formatTimeBn(t.createdAt, lang) : formatShortDateBn(t.createdAt, lang)}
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
