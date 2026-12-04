import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireShop } from "@/lib/dal";
import { getCustomerDetail } from "@/lib/queries";
import { getOrigin } from "@/lib/origin";
import { Avatar, Money, RiskBadge } from "@/components/ui";
import { AddEntryForm } from "@/components/add-entry-form";
import { ReminderActions } from "@/components/reminder-actions";
import { InstallmentPlanner } from "@/components/installment-planner";
import { DeleteTxnButton } from "@/components/delete-txn-button";
import { CustomerForm } from "@/components/customer-form";
import { deleteCustomer } from "@/app/actions/ledger";
import { formatTaka, relativeDaysBn, toBanglaDigits } from "@/lib/bangla";
import { daysSince, formatDateTimeBn } from "@/lib/time";
import { buildReminderText } from "@/lib/reminder";

export async function generateMetadata({ params }: PageProps<"/app/customers/[id]">): Promise<Metadata> {
  const shop = await requireShop();
  const { id } = await params;
  const d = await getCustomerDetail(shop.id, id).catch(() => null);
  return { title: d?.customer.name ?? "কাস্টমার" };
}

export default async function CustomerPage({ params }: PageProps<"/app/customers/[id]">) {
  const shop = await requireShop();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const d = await getCustomerDetail(shop.id, id);
  if (!d) notFound();
  const { customer, txns, balance, risk, lastReminder } = d;
  const origin = await getOrigin();
  const statementUrl = `${origin}/k/${customer.shareToken}`;
  const tone = risk.oldestUnpaidDays > 60 ? "firm" : "polite";
  const reminderText = buildReminderText({ customerName: customer.name, shopName: shop.name, balance, bkashNumber: shop.bkashNumber, statementUrl, tone });

  // running balance, newest first
  const ledger = withRunningBalance(txns).reverse();

  return (
    <div className="space-y-5">
      <Link href="/app/customers" className="text-sm text-muted underline">← সব কাস্টমার</Link>

      <div className="space-y-5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0">
      <div className="space-y-5">
      <section className="card p-5" aria-labelledby="cust-name">
        <div className="flex items-center gap-3">
          <Avatar name={customer.name} />
          <div className="min-w-0 flex-1">
            <h1 id="cust-name" className="truncate text-2xl font-bold">{customer.name}</h1>
            <p className="text-sm text-muted">
              {customer.phone ? <a href={`tel:${customer.phone}`} className="underline">📞 {customer.phone}</a> : "মোবাইল নম্বর নেই"}
              {customer.note ? ` · ${customer.note}` : ""}
            </p>
          </div>
        </div>
        <div className="mt-4 rounded-xl bg-stone-50 p-4 text-center">
          <p className="text-muted">{balance > 0 ? "মোট বাকি" : balance < 0 ? "অগ্রিম জমা" : "হিসাব"}</p>
          <p className={`text-4xl font-bold tabular-nums ${balance > 0 ? "text-credit" : "text-payment"}`}>{balance === 0 ? "✓ সব শোধ" : formatTaka(Math.abs(balance))}</p>
        </div>
      </section>

      <AddEntryForm customerId={customer.id} />

      {balance > 0 && (
        <section className="card p-5" aria-labelledby="remind">
          <h2 id="remind" className="text-lg font-bold">💬 তাগাদা পাঠান</h2>
          <ReminderActions
            customerId={customer.id}
            phone={customer.phone}
            text={reminderText}
            balance={balance}
            statementUrl={statementUrl}
            lastReminder={lastReminder ? relativeDaysBn(daysSince(lastReminder.createdAt)) : null}
          />
        </section>
      )}

      {balance >= 200 && (
        <InstallmentPlanner
          customerId={customer.id}
          customerName={customer.name}
          shopName={shop.name}
          balance={balance}
          phone={customer.phone}
          bkashNumber={shop.bkashNumber}
          startIso={new Date().toISOString().slice(0, 10) + "T06:00:00.000Z"}
          suggested={risk.level === "risky" || risk.level === "watch"}
        />
      )}

      </div>
      <div className="space-y-5">
      <section className="card p-5" aria-labelledby="risk">
        <div className="flex items-center justify-between gap-2">
          <h2 id="risk" className="text-lg font-bold">🛡️ বাকি দেওয়া কি নিরাপদ?</h2>
          <RiskBadge level={risk.level} score={risk.score} />
        </div>
        {risk.level !== "new" && (
          <div className="mt-3" aria-hidden>
            <div className="h-2 overflow-hidden rounded-full bg-stone-200">
              <div className={`h-full ${risk.level === "safe" ? "bg-emerald-600" : risk.level === "watch" ? "bg-amber-500" : "bg-rose-600"}`} style={{ width: `${risk.score}%` }} />
            </div>
            <p className="mt-1 text-right text-xs text-muted">ভরসা স্কোর {toBanglaDigits(risk.score)}/১০০</p>
          </div>
        )}
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {risk.reasons.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <p className="mt-3 rounded-lg bg-stone-50 p-3">
          পরামর্শ: এই কাস্টমারকে সর্বোচ্চ <strong>{formatTaka(risk.suggestedLimit)}</strong> পর্যন্ত বাকি দিন।
        </p>
      </section>

      <section aria-labelledby="ledger">
        <h2 id="ledger" className="mb-2 text-lg font-bold">লেনদেনের খাতা ({toBanglaDigits(txns.length)})</h2>
        {ledger.length === 0 ? (
          <p className="card p-4 text-muted">এখনো কোনো লেনদেন নেই।</p>
        ) : (
          <ul className="card divide-y divide-line">
            {ledger.map((t) => (
              <li key={t.id} className="flex items-center gap-3 p-4">
                <span aria-hidden className={`grid size-10 shrink-0 place-items-center rounded-full ${t.type === "credit" ? "bg-rose-50 text-credit" : "bg-emerald-50 text-payment"}`}>
                  {t.type === "credit" ? "↑" : "↓"}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {t.type === "credit" ? "বাকি দিলাম" : "জমা পেলাম"} {t.source === "voice" && <span className="text-xs" title="ভয়েসে লেখা">🎙️</span>}
                  </p>
                  <p className="truncate text-sm text-muted">
                    {formatDateTimeBn(t.createdAt)}
                    {t.note ? ` · ${t.note}` : ""}
                  </p>
                </div>
                <div className="text-right">
                  <Money amount={t.amount} tone={t.type} />
                  <p className="text-xs text-muted">ব্যালেন্স {formatTaka(t.running)}</p>
                </div>
                <DeleteTxnButton id={t.id} />
              </li>
            ))}
          </ul>
        )}
      </section>

      </div>
      </div>

      <details className="card p-5">
        <summary className="cursor-pointer font-semibold">✏️ কাস্টমারের তথ্য বদলান</summary>
        <div className="mt-4">
          <CustomerForm customer={customer} />
          <form action={deleteCustomer.bind(null, customer.id)} className="mt-4">
            <button className="btn w-full border border-rose-200 bg-white text-credit hover:bg-rose-50">কাস্টমার ও সব লেনদেন মুছুন</button>
          </form>
        </div>
      </details>
    </div>
  );
}

function withRunningBalance<T extends { type: "credit" | "payment"; amount: number }>(txns: T[]) {
  const out: (T & { running: number })[] = [];
  let running = 0;
  for (const t of txns) {
    running += t.type === "credit" ? t.amount : -t.amount;
    out.push({ ...t, running });
  }
  return out;
}
