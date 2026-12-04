"use client";

import { useI18n } from "./prefs";
import type { TrendDay } from "@/lib/trend";

/** 14-day credit vs collection bars. Pure HTML/CSS so it renders on the server and works offline. */
export function TrendChart({ days }: { days: TrendDay[] }) {
  const { L, n: toBanglaDigits, taka: formatTaka } = useI18n();
  const max = Math.max(1, ...days.map((d) => Math.max(d.credit, d.payment)));
  const credit = days.reduce((s, d) => s + d.credit, 0);
  const payment = days.reduce((s, d) => s + d.payment, 0);
  const net = payment - credit;

  return (
    <section className="card p-5" aria-labelledby="trend-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="trend-title" className="text-lg font-bold">{L("গত ১৪ দিন: বাকি বনাম আদায়", "Last 14 days: credit vs collection")}</h2>
        <p className={`text-sm font-semibold ${net >= 0 ? "text-payment" : "text-credit"}`}>
          {net >= 0 ? L(`পাওনা কমেছে ${formatTaka(net)}`, `Dues down ${formatTaka(net)}`) : L(`পাওনা বেড়েছে ${formatTaka(-net)}`, `Dues up ${formatTaka(-net)}`)}
        </p>
      </div>
      <div className="mt-2 flex gap-4 text-sm">
        <span className="flex items-center gap-1.5"><span aria-hidden className="h-3 w-3 rounded-sm bg-credit" />{L("বাকি", "Credit")} {formatTaka(credit)}</span>
        <span className="flex items-center gap-1.5"><span aria-hidden className="h-3 w-3 rounded-sm bg-payment" />{L("আদায়", "Collected")} {formatTaka(payment)}</span>
      </div>

      <div className="mt-4 flex h-36 items-end gap-1" aria-hidden>
        {days.map((d) => (
          <div key={d.key} className="flex h-full flex-1 items-end justify-center gap-[2px]" title={L(`${toBanglaDigits(d.day)} তারিখ: বাকি ${formatTaka(d.credit)}, আদায় ${formatTaka(d.payment)}`, `Day ${d.day}: credit ${formatTaka(d.credit)}, collected ${formatTaka(d.payment)}`)}>
            <div className="w-1/2 max-w-3 rounded-t bg-credit" style={{ height: `${d.credit ? Math.max(3, (d.credit / max) * 100) : 0}%` }} />
            <div className="w-1/2 max-w-3 rounded-t bg-payment" style={{ height: `${d.payment ? Math.max(3, (d.payment / max) * 100) : 0}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-1 border-t border-line pt-1 text-[11px] text-muted" aria-hidden>
        {days.map((d, i) => (
          <span key={d.key} className="flex-1 text-center">{(days.length - 1 - i) % 2 === 0 ? toBanglaDigits(d.day) : ""}</span>
        ))}
      </div>

      <table className="sr-only">
        <caption>{L("গত ১৪ দিনের দিনভিত্তিক বাকি ও আদায়", "Daily credit and collection, last 14 days")}</caption>
        <thead><tr><th scope="col">{L("তারিখ", "Date")}</th><th scope="col">{L("বাকি", "Credit")}</th><th scope="col">{L("আদায়", "Collected")}</th></tr></thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.key}><th scope="row">{L(`${toBanglaDigits(d.day)} তারিখ`, `Day ${d.day}`)}</th><td>{formatTaka(d.credit)}</td><td>{formatTaka(d.payment)}</td></tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
