import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { decideAutoReminder, type AutoDecision } from "./auto-remind";
import { formatTaka } from "./bangla";
import { pickChannel, sendPhoneSms, sendSms, sendTelegram, sendWhatsApp, type Channel, type SendResult } from "./notify";
import { open } from "./secret-box";
import { findPayPattern } from "./payday";
import { buildReminderText } from "./reminder";

export interface AutoOutcome {
  customerId: string;
  name: string;
  balance: number;
  decision: AutoDecision;
  channel: Channel | null;
  status: "sent" | "failed" | "simulated" | "needsManual" | "skipped";
  error?: string;
}

/** Public base URL for links inside automatic messages (no request headers in cron). */
export function siteUrl(fallback?: string): string {
  const fixed = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  return (fixed || fallback || "http://localhost:3000").replace(/\/$/, "");
}

interface RunOptions {
  shopId?: string; // limit to one shop (owner's "run now")
  customerId?: string; // single customer ("send now")
  force?: boolean; // ignore schedule (still requires a due balance)
  now?: Date;
  origin?: string;
}

/**
 * The daily auto-reminder run. Demo shops are never messaged for real:
 * their sends are recorded as "simulated" so judges can see the flow safely.
 */
export async function runAutoReminders(opts: RunOptions = {}): Promise<AutoOutcome[]> {
  const now = opts.now ?? new Date();
  const base = siteUrl(opts.origin);
  const where = [opts.customerId ? eq(schema.customers.id, opts.customerId) : eq(schema.customers.autoRemind, true)];
  if (opts.shopId) where.push(eq(schema.customers.shopId, opts.shopId));

  const custs = await db
    .select({ c: schema.customers, shop: schema.shops })
    .from(schema.customers)
    .innerJoin(schema.shops, eq(schema.shops.id, schema.customers.shopId))
    .where(and(...where));
  if (!custs.length) return [];

  const ids = custs.map((r) => r.c.id);
  const txns = await db
    .select({ customerId: schema.transactions.customerId, type: schema.transactions.type, amount: schema.transactions.amount, createdAt: schema.transactions.createdAt })
    .from(schema.transactions)
    .where(inArray(schema.transactions.customerId, ids));
  const reminders = await db
    .select({ customerId: schema.reminders.customerId, createdAt: schema.reminders.createdAt, status: schema.reminders.status })
    .from(schema.reminders)
    .where(inArray(schema.reminders.customerId, ids))
    .orderBy(desc(schema.reminders.createdAt));

  const out: AutoOutcome[] = [];
  for (const { c, shop } of custs) {
    const mine = txns.filter((t) => t.customerId === c.id);
    const balance = mine.reduce((s, t) => s + (t.type === "credit" ? t.amount : -t.amount), 0);
    const payments = mine.filter((t) => t.type === "payment").map((t) => t.createdAt).sort((a, b) => +a - +b);
    const last = reminders.find((r) => r.customerId === c.id && r.status !== "failed");

    const decision: AutoDecision = opts.force
      ? balance > 0
        ? { send: true, tone: "polite", reason: "interval" }
        : { send: false, reason: "noDue" }
      : decideAutoReminder(
          {
            balance,
            autoRemind: c.autoRemind,
            everyDays: c.autoEveryDays,
            lastReminderAt: last?.createdAt ?? null,
            lastPaymentAt: payments.at(-1) ?? null,
            payPattern: findPayPattern(payments),
          },
          now,
        );

    const row: AutoOutcome = { customerId: c.id, name: c.name, balance, decision, channel: null, status: "skipped" };
    out.push(row);
    if (!decision.send) continue;

    const gwPass = shop.smsGatewayUser ? open(shop.smsGatewayPassEnc) : null;
    const gateway = shop.smsGatewayUser && gwPass ? { user: shop.smsGatewayUser, pass: gwPass } : null;
    const channel = shop.isDemo ? (c.telegramChatId ? "telegram" : "whatsapp") : pickChannel(c, { hasPhoneGateway: !!gateway });
    row.channel = channel;
    if (!channel) {
      row.status = "needsManual"; // shown on the dashboard as a one-tap list
      continue;
    }

    const statementUrl = `${base}/k/${c.shareToken}`;
    let result: SendResult;
    if (shop.isDemo) {
      result = { ok: true };
    } else if (channel === "telegram") {
      result = await sendTelegram(c.telegramChatId!, buildReminderText({ customerName: c.name, shopName: shop.name, balance, bkashNumber: shop.bkashNumber, statementUrl, tone: decision.tone }));
    } else if (channel === "whatsapp") {
      result = await sendWhatsApp(c.phone!, { customerName: c.name, shopName: shop.name, amount: formatTaka(balance), link: statementUrl });
    } else {
      // keep SMS short: one or two segments
      const sms = `${shop.name}: ${c.name}, আপনার বাকি ${formatTaka(balance)}। হিসাব: ${statementUrl}`;
      result = gateway ? await sendPhoneSms(gateway, c.phone!, sms) : await sendSms(c.phone!, sms);
    }

    row.status = shop.isDemo ? "simulated" : result.ok ? "sent" : "failed";
    if (!result.ok) row.error = result.error;
    await db.insert(schema.reminders).values({
      shopId: shop.id,
      customerId: c.id,
      channel,
      amount: balance,
      auto: true,
      status: row.status as "sent" | "failed" | "simulated",
      error: row.error ?? null,
    });
  }
  return out;
}
