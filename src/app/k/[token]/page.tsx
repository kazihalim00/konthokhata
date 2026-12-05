import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getClaimsForStatement, getStatementByToken } from "@/lib/queries";
import { PaidClaimForm } from "@/components/paid-claim-form";
import { methodLabel } from "@/lib/claim";
import { getPrefs } from "@/lib/i18n-server";
import { LangToggle } from "@/components/prefs";
import { PrintButton } from "@/components/print-button";
import { formatDateTimeBn } from "@/lib/time";
import { Logo } from "@/components/ui";
import { telegramBotUsername } from "@/lib/notify";

export async function generateMetadata(): Promise<Metadata> {
  const { L } = await getPrefs();
  return { title: L("আমার হিসাব", "My statement"), robots: { index: false, follow: false } };
}

export default async function StatementPage({ params }: PageProps<"/k/[token]">) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{6,40}$/.test(token)) notFound();
  const s = await getStatementByToken(token);
  if (!s) notFound();
  const recent = [...s.txns].reverse().slice(0, 50);
  const { L, n: toBanglaDigits, taka: formatTaka, lang } = await getPrefs();
  const bot = await telegramBotUsername();
  const claims = await getClaimsForStatement(token);
  return (
    <main id="main" className="mx-auto max-w-lg space-y-4 px-4 py-6">
      <div className="flex items-center justify-between">
        <Logo className="text-brand" />
        <div className="flex gap-2 print-hide">
          <PrintButton />
          <LangToggle />
        </div>
      </div>
      <section className="card p-5 text-center">
        <p className="text-muted">{s.shopName}</p>
        <h1 className="text-2xl font-bold">{L(`${s.customerName}-এর হিসাব`, `${s.customerName}'s statement`)}</h1>
        <p className="mt-3 text-muted">{s.balance > 0 ? L("আপনার মোট বাকি", "Your total due") : L("হিসাব", "Balance")}</p>
        <p className={`text-4xl font-bold ${s.balance > 0 ? "text-credit" : "text-payment"}`}>{s.balance > 0 ? formatTaka(s.balance) : L("✓ সব শোধ", "✓ All paid")}</p>
        {s.balance > 0 && s.bkashNumber && (
          <p className="mt-3 rounded-lg bg-pink-50 p-3 text-pink-900">
            {L("বিকাশে পরিশোধ করুন (Send Money):", "Pay by bKash (Send Money):")} <strong>{s.bkashNumber}</strong>
          </p>
        )}
      </section>
      {s.balance > 0 && <PaidClaimForm token={token} balance={s.balance} hasBkash={!!s.bkashNumber} />}
      {claims.length > 0 && (
        <section className="card p-4" aria-labelledby="my-claims">
          <h2 id="my-claims" className="font-semibold">{L("আপনি যা জানিয়েছেন", "Payments you reported")}</h2>
          <ul className="mt-2 divide-y divide-line">
            {claims.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 py-2">
                <span className="text-sm">
                  {methodLabel(c.method, lang)}
                  {c.trxId ? ` · ${c.trxId}` : ""} · {formatDateTimeBn(c.createdAt, lang)}
                </span>
                <span className="text-right">
                  <span className="block font-semibold">{formatTaka(c.amount)}</span>
                  <span className={`block text-sm ${c.status === "confirmed" ? "text-payment" : c.status === "rejected" ? "text-credit" : "text-amber-800"}`}>
                    {c.status === "confirmed" ? L("✓ খাতায় উঠেছে", "✓ Added") : c.status === "rejected" ? L("✗ দোকানদার পাননি", "✗ Not received") : L("⏳ যাচাই হচ্ছে", "⏳ Being checked")}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {bot && (
        <a
          href={`https://t.me/${bot}?start=${token}`}
          target="_blank"
          rel="noopener noreferrer"
          className="btn w-full bg-[#1b6c9c] text-white hover:bg-[#155a82] print-hide"
        >
          {s.telegramLinked ? L("✓ Telegram নোটিফিকেশন চালু আছে", "✓ Telegram alerts are on") : L("📲 Telegram-এ হিসাবের নোটিফিকেশন নিন (ফ্রি)", "📲 Get statement alerts on Telegram (free)")}
        </a>
      )}
      <section className="card divide-y divide-line" aria-label={L("লেনদেন", "Transactions")}>
        {recent.map((t) => (
          <div key={t.id} className="flex items-center justify-between p-4">
            <div>
              <p className="font-medium">{t.type === "credit" ? L("মাল নিয়েছেন (বাকি)", "Goods on credit") : L("জমা দিয়েছেন", "You paid")}</p>
              <p className="text-sm text-muted">
                {formatDateTimeBn(t.createdAt, lang)}
                {t.note ? ` · ${t.note}` : ""}
              </p>
            </div>
            <span className={`font-semibold ${t.type === "credit" ? "text-credit" : "text-payment"}`}>{formatTaka(t.amount)}</span>
          </div>
        ))}
      </section>
      <p className="text-center text-sm text-muted">
        {L(`মোট ${toBanglaDigits(s.txns.length)}টি লেনদেন · প্রশ্ন থাকলে দোকানে যোগাযোগ করুন:`, `${s.txns.length} transactions in total · Questions? Contact the shop:`)} <a className="underline" href={`tel:${s.shopPhone}`}>{s.shopPhone}</a>
      </p>
    </main>
  );
}
