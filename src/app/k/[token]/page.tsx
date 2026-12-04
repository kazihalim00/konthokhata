import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getStatementByToken } from "@/lib/queries";
import { formatTaka, toBanglaDigits } from "@/lib/bangla";
import { formatDateTimeBn } from "@/lib/time";
import { Logo } from "@/components/ui";

export const metadata: Metadata = { title: "আমার হিসাব", robots: { index: false, follow: false } };

export default async function StatementPage({ params }: PageProps<"/k/[token]">) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{6,40}$/.test(token)) notFound();
  const s = await getStatementByToken(token);
  if (!s) notFound();
  const recent = [...s.txns].reverse().slice(0, 50);
  return (
    <main id="main" className="mx-auto max-w-lg space-y-4 px-4 py-6">
      <div className="flex justify-center">
        <Logo className="text-brand" />
      </div>
      <section className="card p-5 text-center">
        <p className="text-muted">{s.shopName}</p>
        <h1 className="text-2xl font-bold">{s.customerName}-এর হিসাব</h1>
        <p className="mt-3 text-muted">{s.balance > 0 ? "আপনার মোট বাকি" : "হিসাব"}</p>
        <p className={`text-4xl font-bold ${s.balance > 0 ? "text-credit" : "text-payment"}`}>{s.balance > 0 ? formatTaka(s.balance) : "✓ সব শোধ"}</p>
        {s.balance > 0 && s.bkashNumber && (
          <p className="mt-3 rounded-lg bg-pink-50 p-3 text-pink-900">
            বিকাশে পরিশোধ করুন (Send Money): <strong>{s.bkashNumber}</strong>
          </p>
        )}
      </section>
      <section className="card divide-y divide-line" aria-label="লেনদেন">
        {recent.map((t) => (
          <div key={t.id} className="flex items-center justify-between p-4">
            <div>
              <p className="font-medium">{t.type === "credit" ? "মাল নিয়েছেন (বাকি)" : "জমা দিয়েছেন"}</p>
              <p className="text-sm text-muted">
                {formatDateTimeBn(t.createdAt)}
                {t.note ? ` · ${t.note}` : ""}
              </p>
            </div>
            <span className={`font-semibold ${t.type === "credit" ? "text-credit" : "text-payment"}`}>{formatTaka(t.amount)}</span>
          </div>
        ))}
      </section>
      <p className="text-center text-sm text-muted">
        মোট {toBanglaDigits(s.txns.length)}টি লেনদেন · প্রশ্ন থাকলে দোকানে যোগাযোগ করুন: <a className="underline" href={`tel:${s.shopPhone}`}>{s.shopPhone}</a>
      </p>
    </main>
  );
}
