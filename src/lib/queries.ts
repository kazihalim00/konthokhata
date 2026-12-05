import { buildDailyTrend } from "./trend";
import { getPrefs } from "./i18n-server";
import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { assessRisk, computeBalance, type RiskResult } from "./risk";
import { buildMonthlySummary } from "./summary";
import { findPayPattern, isGoodDay, type PayPattern } from "./payday";
import { dhakaParts, sameDhakaDay, sameDhakaMonth } from "./time";
import { decideAutoReminder } from "./auto-remind";
import { pickChannel } from "./notify";

export interface CustomerRow {
  id: string;
  name: string;
  phone: string | null;
  note: string | null;
  shareToken: string;
  balance: number;
  lastActivity: Date | null;
  txnCount: number;
  risk: RiskResult;
  payPattern: PayPattern | null;
  autoRemind: boolean;
  autoEveryDays: number;
  telegramChatId: string | null;
  lastPaymentAt: Date | null;
}

async function loadShopData(shopId: string) {
  const [customers, txns] = await Promise.all([
    db.select().from(schema.customers).where(eq(schema.customers.shopId, shopId)).orderBy(asc(schema.customers.name)),
    db.select().from(schema.transactions).where(eq(schema.transactions.shopId, shopId)).orderBy(asc(schema.transactions.createdAt)),
  ]);
  return { customers, txns };
}

export async function getCustomerRows(shopId: string): Promise<CustomerRow[]> {
  const { customers, txns } = await loadShopData(shopId);
  const { lang } = await getPrefs();
  const byCustomer = new Map<string, typeof txns>();
  txns.forEach((t) => {
    const list = byCustomer.get(t.customerId) ?? [];
    list.push(t);
    byCustomer.set(t.customerId, list);
  });
  return customers.map((c) => {
    const list = byCustomer.get(c.id) ?? [];
    return {
      id: c.id,
      name: c.name,
      phone: c.phone,
      note: c.note,
      shareToken: c.shareToken,
      balance: computeBalance(list),
      lastActivity: list.at(-1)?.createdAt ?? null,
      txnCount: list.length,
      risk: assessRisk(list, new Date(), lang),
      payPattern: findPayPattern(list.filter((t) => t.type === "payment").map((t) => t.createdAt)),
      autoRemind: c.autoRemind,
      autoEveryDays: c.autoEveryDays,
      telegramChatId: c.telegramChatId,
      lastPaymentAt: list.filter((t) => t.type === "payment").at(-1)?.createdAt ?? null,
    };
  });
}

export async function getDashboard(shopId: string, opts: { hasPhoneGateway?: boolean } = {}) {
  const rows = await getCustomerRows(shopId);
  const now = new Date();
  const recent = await db
    .select({
      id: schema.transactions.id,
      type: schema.transactions.type,
      amount: schema.transactions.amount,
      note: schema.transactions.note,
      source: schema.transactions.source,
      createdAt: schema.transactions.createdAt,
      customerId: schema.transactions.customerId,
      customerName: schema.customers.name,
    })
    .from(schema.transactions)
    .innerJoin(schema.customers, eq(schema.customers.id, schema.transactions.customerId))
    .where(eq(schema.transactions.shopId, shopId))
    .orderBy(desc(schema.transactions.createdAt))
    .limit(8);

  const monthTxns = await db
    .select({ type: schema.transactions.type, amount: schema.transactions.amount, createdAt: schema.transactions.createdAt })
    .from(schema.transactions)
    .where(eq(schema.transactions.shopId, shopId));
  const { year, month } = dhakaParts(now);
  const thisMonth = monthTxns.filter((t) => sameDhakaMonth(t.createdAt, year, month));
  const today = monthTxns.filter((t) => sameDhakaDay(t.createdAt, now));

  const totalDue = rows.reduce((s, r) => s + Math.max(0, r.balance), 0);
  const followUps = rows
    .filter((r) => r.balance > 0 && (r.risk.level === "risky" || r.risk.level === "watch" || r.risk.oldestUnpaidDays > 30))
    .sort((a, b) => a.risk.score - b.risk.score)
    .slice(0, 5);

  // Auto reminders: who is due today but has no automatic channel (one-tap list),
  // and how many went out automatically today.
  const reminders = await db
    .select({ customerId: schema.reminders.customerId, createdAt: schema.reminders.createdAt, status: schema.reminders.status, auto: schema.reminders.auto })
    .from(schema.reminders)
    .where(eq(schema.reminders.shopId, shopId))
    .orderBy(desc(schema.reminders.createdAt));
  const lastRem = new Map<string, Date>();
  reminders.forEach((r) => {
    if (r.status !== "failed" && !lastRem.has(r.customerId)) lastRem.set(r.customerId, r.createdAt);
  });
  const autoRows = rows.filter((r) => r.autoRemind);
  const autoQueue = autoRows.filter(
    (r) =>
      !pickChannel(r, { hasPhoneGateway: !!opts.hasPhoneGateway }) &&
      decideAutoReminder(
        { balance: r.balance, autoRemind: true, everyDays: r.autoEveryDays, lastReminderAt: lastRem.get(r.id) ?? null, lastPaymentAt: r.lastPaymentAt, payPattern: r.payPattern },
        now,
      ).send,
  );

  return {
    auto: {
      enabled: autoRows.length,
      sentToday: reminders.filter((r) => r.auto && (r.status === "sent" || r.status === "simulated") && sameDhakaDay(r.createdAt, now)).length,
      queue: autoQueue,
    },
    totalDue,
    customersWithDue: rows.filter((r) => r.balance > 0).length,
    customerCount: rows.length,
    monthCredit: thisMonth.filter((t) => t.type === "credit").reduce((s, t) => s + t.amount, 0),
    monthCollected: thisMonth.filter((t) => t.type === "payment").reduce((s, t) => s + t.amount, 0),
    todayCredit: today.filter((t) => t.type === "credit").reduce((s, t) => s + t.amount, 0),
    todayCollected: today.filter((t) => t.type === "payment").reduce((s, t) => s + t.amount, 0),
    followUps,
    recent,
    trend: buildDailyTrend(monthTxns, now, 14),
    goodDayToAsk: rows
      .filter((r) => r.balance > 0 && r.payPattern && isGoodDay(r.payPattern, now))
      .sort((a, b) => b.balance - a.balance)
      .slice(0, 5),
  };
}

export async function getCustomerDetail(shopId: string, customerId: string) {
  const [customer] = await db
    .select()
    .from(schema.customers)
    .where(and(eq(schema.customers.id, customerId), eq(schema.customers.shopId, shopId)))
    .limit(1);
  if (!customer) return null;
  const txns = await db
    .select()
    .from(schema.transactions)
    .where(and(eq(schema.transactions.customerId, customerId), eq(schema.transactions.shopId, shopId)))
    .orderBy(asc(schema.transactions.createdAt));
  const lastReminder = await db
    .select()
    .from(schema.reminders)
    .where(eq(schema.reminders.customerId, customerId))
    .orderBy(desc(schema.reminders.createdAt))
    .limit(1);
  return {
    customer,
    txns,
    balance: computeBalance(txns),
    risk: assessRisk(txns, new Date(), (await getPrefs()).lang),
    payPattern: findPayPattern(txns.filter((t) => t.type === "payment").map((t) => t.createdAt)),
    lastReminder: lastReminder[0] ?? null,
    autoHistory: await db
      .select()
      .from(schema.reminders)
      .where(and(eq(schema.reminders.customerId, customerId), eq(schema.reminders.auto, true)))
      .orderBy(desc(schema.reminders.createdAt))
      .limit(5),
  };
}

export async function getMonthlySummary(shopId: string, year: number, month: number) {
  const { customers, txns } = await loadShopData(shopId);
  const names = new Map(customers.map((c) => [c.id, c.name]));
  const summaryTxns = txns.map((t) => ({
    customerId: t.customerId,
    customerName: names.get(t.customerId) ?? "",
    type: t.type,
    amount: t.amount,
    createdAt: t.createdAt,
  }));
  const balances = customers.map((c) => ({
    name: c.name,
    balance: computeBalance(txns.filter((t) => t.customerId === c.id)),
  }));
  const now = dhakaParts(new Date());
  const asOfDay = now.year === year && now.month === month ? now.day : undefined;
  return buildMonthlySummary(summaryTxns, balances, year, month, asOfDay, (await getPrefs()).lang);
}

export async function getStatementByToken(token: string) {
  const [row] = await db
    .select({ customer: schema.customers, shop: schema.shops })
    .from(schema.customers)
    .innerJoin(schema.shops, eq(schema.shops.id, schema.customers.shopId))
    .where(eq(schema.customers.shareToken, token))
    .limit(1);
  if (!row) return null;
  const txns = await db
    .select()
    .from(schema.transactions)
    .where(eq(schema.transactions.customerId, row.customer.id))
    .orderBy(asc(schema.transactions.createdAt));
  return {
    customerName: row.customer.name,
    shopName: row.shop.name,
    shopPhone: row.shop.phone,
    bkashNumber: row.shop.bkashNumber,
    telegramLinked: !!row.customer.telegramChatId,
    txns,
    balance: computeBalance(txns),
  };
}

export async function listCustomerNames(shopId: string) {
  return db.select({ id: schema.customers.id, name: schema.customers.name }).from(schema.customers).where(eq(schema.customers.shopId, shopId));
}

/** Everything a spoken question about the ledger can need ("করিমের কত বাকি?"). */
export async function getAskData(shopId: string, now = new Date()) {
  const rows = await getCustomerRows(shopId);
  const txns = await db
    .select({ type: schema.transactions.type, amount: schema.transactions.amount, createdAt: schema.transactions.createdAt })
    .from(schema.transactions)
    .where(eq(schema.transactions.shopId, shopId));
  const sum = (list: typeof txns) => ({
    collected: list.filter((t) => t.type === "payment").reduce((s, t) => s + t.amount, 0),
    credit: list.filter((t) => t.type === "credit").reduce((s, t) => s + t.amount, 0),
  });
  const { year, month } = dhakaParts(now);
  const yesterday = new Date(now.getTime() - 86_400_000);
  return {
    customers: rows.map((r) => ({ id: r.id, name: r.name, balance: r.balance, lastPaymentAt: r.lastPaymentAt })),
    totalDue: rows.reduce((s, r) => s + Math.max(0, r.balance), 0),
    customersWithDue: rows.filter((r) => r.balance > 0).length,
    today: sum(txns.filter((t) => sameDhakaDay(t.createdAt, now))),
    yesterday: sum(txns.filter((t) => sameDhakaDay(t.createdAt, yesterday))),
    month: sum(txns.filter((t) => sameDhakaMonth(t.createdAt, year, month))),
  };
}

/** "I paid" messages from customers that the owner still has to check. */
export async function getPendingClaims(shopId: string) {
  return db
    .select({
      id: schema.paymentClaims.id,
      amount: schema.paymentClaims.amount,
      method: schema.paymentClaims.method,
      trxId: schema.paymentClaims.trxId,
      note: schema.paymentClaims.note,
      createdAt: schema.paymentClaims.createdAt,
      customerId: schema.paymentClaims.customerId,
      customerName: schema.customers.name,
    })
    .from(schema.paymentClaims)
    .innerJoin(schema.customers, eq(schema.customers.id, schema.paymentClaims.customerId))
    .where(and(eq(schema.paymentClaims.shopId, shopId), eq(schema.paymentClaims.status, "pending")))
    .orderBy(desc(schema.paymentClaims.createdAt));
}

/** The customer's own recent claims, shown on their statement. */
export async function getClaimsForStatement(token: string) {
  return db
    .select({ id: schema.paymentClaims.id, amount: schema.paymentClaims.amount, method: schema.paymentClaims.method, trxId: schema.paymentClaims.trxId, status: schema.paymentClaims.status, createdAt: schema.paymentClaims.createdAt })
    .from(schema.paymentClaims)
    .innerJoin(schema.customers, eq(schema.customers.id, schema.paymentClaims.customerId))
    .where(eq(schema.customers.shareToken, token))
    .orderBy(desc(schema.paymentClaims.createdAt))
    .limit(5);
}
