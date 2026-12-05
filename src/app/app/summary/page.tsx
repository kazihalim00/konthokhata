import type { Metadata } from "next";
import Link from "next/link";
import { requireShop } from "@/lib/dal";
import { getMonthlySummary } from "@/lib/queries";
import { speakable } from "@/lib/summary";
import { dhakaParts } from "@/lib/time";
import { getPrefs } from "@/lib/i18n-server";
import { SpeakButton } from "@/components/speak-button";
import { PrintButton } from "@/components/print-button";
import { StatCard, Money } from "@/components/ui";

export async function generateMetadata(): Promise<Metadata> {
  const { L } = await getPrefs();
  return { title: L("মাসের হিসাব", "Monthly report") };
}

export default async function SummaryPage({ searchParams }: PageProps<"/app/summary">) {
  const shop = await requireShop();
  const sp = await searchParams;
  const now = dhakaParts(new Date());
  const [y, m] = typeof sp.m === "string" && /^\d{4}-\d{2}$/.test(sp.m) ? sp.m.split("-").map(Number) : [now.year, now.month + 1];
  const year = y;
  const month = m - 1;
  const s = await getMonthlySummary(shop.id, year, month);

  const prev = month === 0 ? `${year - 1}-12` : `${year}-${String(month).padStart(2, "0")}`;
  const nextDate = month === 11 ? { y: year + 1, m: 1 } : { y: year, m: month + 2 };
  const isCurrent = year === now.year && month === now.month;
  const next = `${nextDate.y}-${String(nextDate.m).padStart(2, "0")}`;
  const max = Math.max(...s.dailyCollected, 1);
  const { L, n: toBanglaDigits, taka: formatTaka } = await getPrefs();

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <Link href={`/app/summary?m=${prev}`} className="btn-outline min-h-11 px-3" aria-label={L("আগের মাস", "Previous month")}>←</Link>
        <h1 className="text-2xl font-bold">{s.monthLabel}</h1>
        {isCurrent ? <span className="w-11" /> : <Link href={`/app/summary?m=${next}`} className="btn-outline min-h-11 px-3" aria-label={L("পরের মাস", "Next month")}>→</Link>}
      </div>

      <section className="card p-5" aria-labelledby="sum-title">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="sum-title" className="text-lg font-bold">{L("📋 মাসের সারাংশ", "📋 Month summary")}</h2>
          <div className="flex gap-2">
            <SpeakButton text={speakable([...s.lines, ...s.tips])} />
            <PrintButton />
          </div>
        </div>
        <div className="mt-3 space-y-2 text-lg leading-relaxed">
          {s.lines.map((l) => (
            <p key={l}>{l}</p>
          ))}
        </div>
        {s.tips.length > 0 && (
          <div className="mt-4 space-y-2">
            {s.tips.map((t) => (
              <p key={t} className="rounded-lg bg-amber-50 p-3 text-amber-950">💡 {t}</p>
            ))}
          </div>
        )}
      </section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label={L("সংখ্যায় হিসাব", "Key numbers")}>
        <StatCard label={L("বাকি দিয়েছেন", "Credit given")} value={<Money amount={s.creditGiven} tone="credit" />} tone="credit" />
        <StatCard label={L("আদায় হয়েছে", "Collected")} value={<Money amount={s.collected} tone="payment" />} tone="payment" />
        <StatCard label={L("আদায়ের হার", "Collection rate")} value={s.collectionRate === null ? "—" : `${toBanglaDigits(Math.min(100, Math.round(s.collectionRate * 100)))}%${s.collectionRate > 1 ? "+" : ""}`} />
        <StatCard label={L("মোট পাওনা", "Total receivable")} value={<Money amount={s.totalOutstanding} />} />
      </section>

      <section className="card p-5" aria-labelledby="chart-title">
        <h2 id="chart-title" className="text-lg font-bold">{L("দিনভিত্তিক আদায়", "Daily collection")}</h2>
        <div className="mt-4 flex h-40 items-end gap-[2px]" role="img" aria-label={L(`${s.monthLabel} মাসে প্রতিদিনের আদায়ের চার্ট। মোট ${formatTaka(s.collected)}`, `Daily collection chart for ${s.monthLabel}. Total ${formatTaka(s.collected)}`)}>
          {s.dailyCollected.map((v, i) => (
            <div key={i} className="group relative flex-1">
              <div className="w-full rounded-t bg-payment/80 group-hover:bg-payment" style={{ height: `${Math.max(v > 0 ? 4 : 1, (v / max) * 150)}px`, opacity: v > 0 ? 1 : 0.25 }} />
              {v > 0 && (
                <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded bg-ink px-2 py-1 text-xs text-paper group-hover:block">
                  {L(`${toBanglaDigits(i + 1)} তারিখ`, `Day ${i + 1}`)}: {formatTaka(v)}
                </span>
              )}
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-xs text-muted">
          <span>{toBanglaDigits(1)}</span>
          <span>{toBanglaDigits(Math.ceil(s.dailyCollected.length / 2))}</span>
          <span>{toBanglaDigits(s.dailyCollected.length)}</span>
        </div>
      </section>
    </div>
  );
}
