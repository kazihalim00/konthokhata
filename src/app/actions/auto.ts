"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { EVERY_DAYS_OPTIONS } from "@/lib/auto-remind";
import { runAutoReminders, type AutoOutcome } from "@/lib/auto-run";
import { requireShop } from "@/lib/dal";
import { channelsConfigured, setTelegramWebhook } from "@/lib/notify";
import { getOrigin } from "@/lib/origin";

export async function setAutoRemind(customerId: string, on: boolean, everyDays: number) {
  const shop = await requireShop();
  const days = (EVERY_DAYS_OPTIONS as readonly number[]).includes(everyDays) ? everyDays : 7;
  await db
    .update(schema.customers)
    .set({ autoRemind: on, autoEveryDays: days })
    .where(and(eq(schema.customers.id, customerId), eq(schema.customers.shopId, shop.id)));
  revalidatePath(`/app/customers/${customerId}`);
  revalidatePath("/app");
}

export interface RunSummary {
  ok: boolean;
  sent: number;
  needsManual: number;
  failed: number;
  checked: number;
  items: Pick<AutoOutcome, "customerId" | "name" | "status" | "channel">[];
}

/** Owner taps "check now": runs today's schedule for this shop only. */
export async function runMyAutoReminders(): Promise<RunSummary> {
  const shop = await requireShop();
  const results = await runAutoReminders({ shopId: shop.id, origin: await getOrigin() });
  revalidatePath("/app");
  const acted = results.filter((r) => r.status !== "skipped");
  return {
    ok: true,
    checked: results.length,
    sent: acted.filter((r) => r.status === "sent" || r.status === "simulated").length,
    failed: acted.filter((r) => r.status === "failed").length,
    needsManual: acted.filter((r) => r.status === "needsManual").length,
    items: acted.map(({ customerId, name, status, channel }) => ({ customerId, name, status, channel })),
  };
}

/** "Send automatically now" for one customer, ignoring the schedule. */
export async function sendAutoNow(customerId: string): Promise<{ ok: boolean; status: AutoOutcome["status"] | "none"; error?: string }> {
  const shop = await requireShop();
  const [r] = await runAutoReminders({ shopId: shop.id, customerId, force: true, origin: await getOrigin() });
  revalidatePath(`/app/customers/${customerId}`);
  if (!r) return { ok: false, status: "none" };
  return { ok: r.status === "sent" || r.status === "simulated", status: r.status, error: r.error };
}

/** Registers this site as the Telegram bot's webhook (idempotent). */
export async function connectTelegramBot(): Promise<{ ok: boolean; error?: string }> {
  await requireShop();
  if (!channelsConfigured().telegram) return { ok: false, error: "TELEGRAM_BOT_TOKEN নেই" };
  const res = await setTelegramWebhook(`${await getOrigin()}/api/telegram`);
  return res.ok ? { ok: true } : { ok: false, error: res.error };
}
