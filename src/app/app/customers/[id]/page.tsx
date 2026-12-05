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
import { PrintButton } from "@/components/print-button";
import { CustomerForm } from "@/components/customer-form";
import { deleteCustomer } from "@/app/actions/ledger";
import { relativeDaysBn } from "@/lib/bangla";
import { getPrefs } from "@/lib/i18n-server";
import { describePattern, isGoodDay, nextGoodDay } from "@/lib/payday";
import { daysSince, formatDateTimeBn, formatShortDateBn } from "@/lib/time";
import { buildReminderText } from "@/lib/reminder";
import { AutoRemindCard } from "@/components/auto-remind-card";
import { nextAutoDate } from "@/lib/auto-remind";
import { pickChannel, telegramBotUsername } from "@/lib/notify";

export async function generateMetadata({ params }: PageProps<"/app/customers/[id]">): Promise<Metadata> {
  const shop = await requireShop();
  const { id } = await params;
  const d = await getCustomerDetail(shop.id, id).catch(() => null);
  return { title: d?.customer.name ?? (await getPrefs()).L("কাস্টমার", "Customer") };
}

export default async function CustomerPage({ params }: PageProps<"/app/customers/[id]">) {
  const shop = await requireShop();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const d = await getCustomerDetail(shop.id, id);
  if (!d) notFound();
  const { customer, txns, balance, risk, payPattern, lastReminder, autoHistory } = d;
  const { L, n: toBanglaDigits, taka: formatTaka, lang } = await getPrefs();
  const botName = await telegramBotUsername();
  const origin = await getOrigin();
  const statementUrl = `${origin}/k/${customer.shareToken}`;
  const tone = risk.oldestUnpaidDays > 60 ? "firm" : "polite";
  const reminderText = buildReminderText({ customerName: customer.name, shopName: shop.name, balance, bkashNumber: shop.bkashNumber, statementUrl, tone });

  // running balance, newest first
  const ledger = withRunningBalance(txns).reverse();

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <Link href="/app/customers" className="text-sm text-muted underline print-hide">{L("← সব কাস্টমার", "← All customers")}</Link>
        <PrintButton />
      </div>
      <p className="hidden text-sm print:block">
        {shop.name} · {L("হিসাবের কপি", "Statement")} · {formatDateTimeBn(new Date(), lang)}
      </p>

      <div className="space-y-5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0">
      <div className="space-y-5">
      <section className="card p-5" aria-labelledby="cust-name">
        <div className="flex items-center gap-3">
          <Avatar name={customer.name} />
          <div className="min-w-0 flex-1">
            <h1 id="cust-name" className="truncate text-2xl font-bold">{customer.name}</h1>
            <p className="text-sm text-muted">
              {customer.phone ? <a href={`tel:${customer.phone}`} className="underline">📞 {customer.phone}</a> : L("মোবাইল নম্বর নেই", "No mobile number")}
              {customer.note ? ` · ${customer.note}` : ""}
            </p>
          </div>
        </div>
        <div className="mt-4 rounded-xl bg-stone-50 p-4 text-center">
          <p className="text-muted">{balance > 0 ? L("মোট বাকি", "Total due") : balance < 0 ? L("অগ্রিম জমা", "Advance paid") : L("হিসাব", "Balance")}</p>
          <p className={`text-4xl font-bold tabular-nums ${balance > 0 ? "text-credit" : "text-payment"}`}>{balance === 0 ? L("✓ সব শোধ", "✓ All paid") : formatTaka(Math.abs(balance))}</p>
        </div>
      </section>

      <div className="print-hide">
        <AddEntryForm customerId={customer.id} />
      </div>

      {balance > 0 && (
        <section className="card p-5 print-hide" aria-labelledby="remind">
          <h2 id="remind" className="text-lg font-bold">{L("💬 তাগাদা পাঠান", "💬 Send a reminder")}</h2>
          {payPattern && (
            <p className={`mt-2 rounded-lg p-3 ${isGoodDay(payPattern, new Date()) ? "bg-emerald-50 text-emerald-900" : "bg-sky-50 text-sky-900"}`}>
              <span aria-hidden>📅 </span>
              {describePattern(payPattern, lang, toBanglaDigits)}{L("।", ".")}{" "}
              <strong>
                {isGoodDay(payPattern, new Date())
                  ? L("আজই চাওয়ার ভালো দিন।", "Today is a good day to ask.")
                  : L(`চাওয়ার ভালো দিন: ${formatShortDateBn(nextGoodDay(payPattern, new Date()), lang)}`, `Best day to ask: ${formatShortDateBn(nextGoodDay(payPattern, new Date()), lang)}`)}
              </strong>
            </p>
          )}
          <ReminderActions
            customerId={customer.id}
            phone={customer.phone}
            text={reminderText}
            balance={balance}
            statementUrl={statementUrl}
            lastReminder={lastReminder ? relativeDaysBn(daysSince(lastReminder.createdAt), lang) : null}
          />
        </section>
      )}

      {(balance > 0 || customer.autoRemind) && (
        <AutoRemindCard
          customerId={customer.id}
          enabled={customer.autoRemind}
          everyDays={customer.autoEveryDays}
          channel={shop.isDemo ? (customer.telegramChatId ? "telegram" : "whatsapp") : pickChannel(customer, { hasPhoneGateway: !!(shop.smsGatewayUser && shop.smsGatewayPassEnc) })}
          telegramLinked={!!customer.telegramChatId}
          telegramOptInUrl={botName ? `https://t.me/${botName}?start=${customer.shareToken}` : null}
          nextDate={formatShortDateBn(
            nextAutoDate({ everyDays: customer.autoEveryDays, lastReminderAt: lastReminder?.createdAt ?? null, payPattern }, new Date(), nextGoodDay),
            lang,
          )}
          history={autoHistory.map((h) => ({ id: h.id, when: formatDateTimeBn(h.createdAt, lang), channel: h.channel, status: h.status }))}
          isDemo={shop.isDemo}
          hasDue={balance > 0}
        />
      )}

      {balance >= 200 && (
        <div className="print-hide">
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
        </div>
      )}

      </div>
      <div className="space-y-5">
      <section className="card p-5" aria-labelledby="risk">
        <div className="flex items-center justify-between gap-2">
          <h2 id="risk" className="text-lg font-bold">{L("🛡️ বাকি দেওয়া কি নিরাপদ?", "🛡️ Is it safe to give credit?")}</h2>
          <RiskBadge level={risk.level} score={risk.score} />
        </div>
        {risk.level !== "new" && (
          <div className="mt-3" aria-hidden>
            <div className="h-2 overflow-hidden rounded-full bg-stone-200">
              <div className={`h-full ${risk.level === "safe" ? "bg-emerald-600" : risk.level === "watch" ? "bg-amber-500" : "bg-rose-600"}`} style={{ width: `${risk.score}%` }} />
            </div>
            <p className="mt-1 text-right text-xs text-muted">{L("ভরসা স্কোর", "Trust score")} {toBanglaDigits(risk.score)}/{toBanglaDigits(100)}</p>
          </div>
        )}
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {risk.reasons.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <p className="mt-3 rounded-lg bg-stone-50 p-3">
          {L("পরামর্শ: এই কাস্টমারকে সর্বোচ্চ", "Tip: give this customer at most")} <strong>{formatTaka(risk.suggestedLimit)}</strong> {L("পর্যন্ত বাকি দিন।", "on credit.")}
        </p>
      </section>

      <section aria-labelledby="ledger">
        <h2 id="ledger" className="mb-2 text-lg font-bold">{L("লেনদেনের খাতা", "Ledger")} ({toBanglaDigits(txns.length)})</h2>
        {ledger.length === 0 ? (
          <p className="card p-4 text-muted">{L("এখনো কোনো লেনদেন নেই।", "No transactions yet.")}</p>
        ) : (
          <ul className="card divide-y divide-line">
            {ledger.map((t) => (
              <li key={t.id} className="flex items-center gap-3 p-4">
                <span aria-hidden className={`grid size-10 shrink-0 place-items-center rounded-full ${t.type === "credit" ? "bg-rose-50 text-credit" : "bg-emerald-50 text-payment"}`}>
                  {t.type === "credit" ? "↑" : "↓"}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {t.type === "credit" ? L("বাকি দিলাম", "Gave credit") : L("জমা পেলাম", "Got payment")} {t.source === "voice" && <span className="text-xs" title={L("ভয়েসে লেখা", "Recorded by voice")}>🎙️</span>}
                  </p>
                  <p className="truncate text-sm text-muted">
                    {formatDateTimeBn(t.createdAt, lang)}
                    {t.note ? ` · ${t.note}` : ""}
                  </p>
                </div>
                <div className="text-right">
                  <Money amount={t.amount} tone={t.type} />
                  <p className="text-xs text-muted">{L("ব্যালেন্স", "Balance")} {formatTaka(t.running)}</p>
                </div>
                <DeleteTxnButton id={t.id} />
              </li>
            ))}
          </ul>
        )}
      </section>

      </div>
      </div>

      <details className="card p-5 print-hide">
        <summary className="cursor-pointer font-semibold">{L("✏️ কাস্টমারের তথ্য বদলান", "✏️ Edit customer")}</summary>
        <div className="mt-4">
          <CustomerForm customer={customer} />
          <form action={deleteCustomer.bind(null, customer.id)} className="mt-4">
            <button className="btn w-full border border-rose-200 bg-surface text-credit hover:bg-rose-50">{L("কাস্টমার ও সব লেনদেন মুছুন", "Delete customer and all transactions")}</button>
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
