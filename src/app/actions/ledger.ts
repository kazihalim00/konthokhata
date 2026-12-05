"use server";

import { randomBytes } from "node:crypto";
import { and, eq, gte, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireShop } from "@/lib/dal";
import { normalizeBdPhone } from "@/lib/phone";
import { parseBanglaNumber } from "@/lib/bangla";
import { normalizeName, phoneticScore } from "@/lib/parser";
import { listCustomerNames } from "@/lib/queries";

export type ActionResult = { ok: true; message?: string; id?: string } | { ok: false; error: string };

const newToken = () => randomBytes(9).toString("base64url");

function revalidateAll(customerId?: string) {
  revalidatePath("/app", "layout");
  if (customerId) revalidatePath(`/app/customers/${customerId}`);
}

// ---------- customers ----------

const customerSchema = z.object({
  name: z.string().trim().min(1, "নাম দিন").max(60),
  phone: z
    .string()
    .optional()
    .transform((v, ctx) => {
      if (!v || !v.trim()) return null;
      const p = normalizeBdPhone(v);
      if (!p) ctx.addIssue({ code: "custom", message: "সঠিক মোবাইল নম্বর দিন" });
      return p;
    }),
  note: z.string().trim().max(200).optional().transform((v) => v || null),
});

export async function createCustomer(_prev: ActionResult | undefined, formData: FormData): Promise<ActionResult> {
  const shop = await requireShop();
  const parsed = customerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const [c] = await db
    .insert(schema.customers)
    .values({ shopId: shop.id, ...parsed.data, shareToken: newToken() })
    .returning({ id: schema.customers.id });
  revalidateAll();
  redirect(`/app/customers/${c.id}`);
}

export async function updateCustomer(customerId: string, _prev: ActionResult | undefined, formData: FormData): Promise<ActionResult> {
  const shop = await requireShop();
  const parsed = customerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  await db
    .update(schema.customers)
    .set(parsed.data)
    .where(and(eq(schema.customers.id, customerId), eq(schema.customers.shopId, shop.id)));
  revalidateAll(customerId);
  return { ok: true, message: "তথ্য সংরক্ষিত হয়েছে" };
}

export async function deleteCustomer(customerId: string) {
  const shop = await requireShop();
  await db.delete(schema.customers).where(and(eq(schema.customers.id, customerId), eq(schema.customers.shopId, shop.id)));
  revalidateAll();
  redirect("/app/customers");
}

export async function regenerateShareToken(customerId: string) {
  const shop = await requireShop();
  await db
    .update(schema.customers)
    .set({ shareToken: newToken() })
    .where(and(eq(schema.customers.id, customerId), eq(schema.customers.shopId, shop.id)));
  revalidateAll(customerId);
}

// ---------- transactions ----------

const txnSchema = z.object({
  customerId: z.string().uuid(),
  type: z.enum(["credit", "payment"]),
  amount: z.coerce.string().transform((v, ctx) => {
    const n = /^\s*[\d০-৯.,]+\s*$/.test(v) ? Number(v.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/,/g, "")) : parseBanglaNumber(v);
    if (!n || !Number.isFinite(n) || n <= 0) ctx.addIssue({ code: "custom", message: "টাকার পরিমাণ দিন" });
    else if (n > 10_000_000) ctx.addIssue({ code: "custom", message: "পরিমাণ অনেক বেশি" });
    return Math.round(n ?? 0);
  }),
  note: z.string().trim().max(200).optional().transform((v) => v || null),
  source: z.enum(["manual", "voice"]).default("manual"),
});

async function assertCustomer(shopId: string, customerId: string) {
  const [c] = await db
    .select({ id: schema.customers.id })
    .from(schema.customers)
    .where(and(eq(schema.customers.id, customerId), eq(schema.customers.shopId, shopId)))
    .limit(1);
  return !!c;
}

export async function addTransaction(_prev: ActionResult | undefined, formData: FormData): Promise<ActionResult> {
  const shop = await requireShop();
  const parsed = txnSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  if (!(await assertCustomer(shop.id, parsed.data.customerId))) return { ok: false, error: "কাস্টমার পাওয়া যায়নি" };
  const [t] = await db.insert(schema.transactions).values({ shopId: shop.id, ...parsed.data }).returning({ id: schema.transactions.id });
  revalidateAll(parsed.data.customerId);
  return { ok: true, id: t.id, message: parsed.data.type === "credit" ? "বাকি লেখা হয়েছে" : "জমা লেখা হয়েছে" };
}

export async function deleteTransaction(transactionId: string) {
  const shop = await requireShop();
  const [t] = await db
    .delete(schema.transactions)
    .where(and(eq(schema.transactions.id, transactionId), eq(schema.transactions.shopId, shop.id)))
    .returning({ customerId: schema.transactions.customerId });
  revalidateAll(t?.customerId);
}

// ---------- voice ----------

const voiceCommitSchema = z.object({
  customerId: z.string().uuid().optional(),
  newCustomerName: z.string().trim().min(1).max(60).optional(),
  type: z.enum(["credit", "payment"]),
  amount: z.number().int().positive().max(10_000_000),
  note: z.string().trim().max(200).nullable().optional(),
  clientRef: z.string().min(8).max(64).optional(),
  createdAt: z.string().datetime().optional(), // when it was spoken (offline queue)
  source: z.enum(["voice", "manual"]).optional(),
});

export async function commitVoiceEntry(input: z.input<typeof voiceCommitSchema>): Promise<ActionResult> {
  const shop = await requireShop();
  const parsed = voiceCommitSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "তথ্য অসম্পূর্ণ" };
  const data = parsed.data;

  // Idempotent: a queued entry that was already synced is not written twice.
  if (data.clientRef) {
    const [dup] = await db
      .select({ customerId: schema.transactions.customerId })
      .from(schema.transactions)
      .where(and(eq(schema.transactions.clientRef, data.clientRef), eq(schema.transactions.shopId, shop.id)))
      .limit(1);
    if (dup) return { ok: true, id: dup.customerId, message: "already-synced" };
  }

  let customerId = data.customerId;
  if (!customerId) {
    if (!data.newCustomerName) return { ok: false, error: "কাস্টমার বেছে নিন" };
    // Reuse a customer with the same name, also across scripts ("Karim" = "করিম"),
    // e.g. two offline entries for a new person.
    const existing = (await listCustomerNames(shop.id)).find(
      (c) => normalizeName(c.name) === normalizeName(data.newCustomerName!) || phoneticScore(c.name, data.newCustomerName!) >= 0.88,
    );
    if (existing) customerId = existing.id;
    else {
      const [c] = await db
        .insert(schema.customers)
        .values({ shopId: shop.id, name: data.newCustomerName, shareToken: newToken() })
        .returning({ id: schema.customers.id });
      customerId = c.id;
    }
  } else if (!(await assertCustomer(shop.id, customerId))) return { ok: false, error: "কাস্টমার পাওয়া যায়নি" };

  let createdAt: Date | undefined;
  if (data.createdAt) {
    const t = new Date(data.createdAt);
    const now = Date.now();
    if (t.getTime() <= now && now - t.getTime() < 30 * 86_400_000) createdAt = t;
  }

  await db.insert(schema.transactions).values({
    shopId: shop.id,
    customerId,
    type: data.type,
    amount: data.amount,
    note: data.note ?? null,
    source: data.source ?? "voice",
    clientRef: data.clientRef ?? null,
    ...(createdAt ? { createdAt } : {}),
  });
  revalidateAll(customerId);
  return { ok: true, id: customerId };
}

/**
 * "ভুল হয়েছে? মুছে দিন": undo entries just saved from the voice/quick dialog.
 * Only entries of this shop from the last 15 minutes; a customer that was
 * created by that entry and now has no transactions is removed too.
 */
export async function undoEntries(clientRefs: string[]): Promise<ActionResult> {
  const shop = await requireShop();
  const refs = clientRefs.filter((r) => typeof r === "string" && r.length >= 8 && r.length <= 64).slice(0, 10);
  if (!refs.length) return { ok: false, error: "তথ্য অসম্পূর্ণ" };
  const since = new Date(Date.now() - 15 * 60_000);
  const removed = await db
    .delete(schema.transactions)
    .where(and(eq(schema.transactions.shopId, shop.id), inArray(schema.transactions.clientRef, refs), gte(schema.transactions.createdAt, since)))
    .returning({ customerId: schema.transactions.customerId });
  for (const customerId of new Set(removed.map((r) => r.customerId))) {
    const [left] = await db.select({ id: schema.transactions.id }).from(schema.transactions).where(eq(schema.transactions.customerId, customerId)).limit(1);
    if (!left)
      await db
        .delete(schema.customers)
        .where(and(eq(schema.customers.id, customerId), eq(schema.customers.shopId, shop.id), gte(schema.customers.createdAt, since)));
    revalidateAll(customerId);
  }
  return { ok: true, message: "মুছে ফেলা হয়েছে" };
}

// ---------- reminders & settings ----------

export async function logReminder(customerId: string, channel: "whatsapp" | "sms" | "telegram", amount: number) {
  const shop = await requireShop();
  if (!(await assertCustomer(shop.id, customerId))) return;
  await db.insert(schema.reminders).values({ shopId: shop.id, customerId, channel, amount: Math.max(0, Math.round(amount)) });
  revalidateAll(customerId);
}

const settingsSchema = z.object({
  name: z.string().trim().min(2, "দোকানের নাম দিন").max(80),
  ownerName: z.string().trim().min(2, "নাম দিন").max(60),
  bkashNumber: z
    .string()
    .optional()
    .transform((v, ctx) => {
      if (!v || !v.trim()) return null;
      const p = normalizeBdPhone(v);
      if (!p) ctx.addIssue({ code: "custom", message: "সঠিক বিকাশ নম্বর দিন" });
      return p;
    }),
});

export async function updateSettings(_prev: ActionResult | undefined, formData: FormData): Promise<ActionResult> {
  const shop = await requireShop();
  const parsed = settingsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  await db.update(schema.shops).set(parsed.data).where(eq(schema.shops.id, shop.id));
  revalidateAll();
  return { ok: true, message: "সেটিংস সংরক্ষিত হয়েছে" };
}

// ---------- import from a paper khata photo ----------

const importSchema = z
  .array(
    z.object({
      customerId: z.string().uuid().optional(),
      name: z.string().trim().min(1).max(60),
      type: z.enum(["credit", "payment"]),
      amount: z.number().int().positive().max(10_000_000),
      note: z.string().trim().max(120).nullable().optional(),
    }),
  )
  .min(1)
  .max(100);

export async function importKhataRows(input: z.input<typeof importSchema>): Promise<ActionResult & { count?: number; created?: number }> {
  const shop = await requireShop();
  const parsed = importSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "তথ্য অসম্পূর্ণ" };
  const known = await listCustomerNames(shop.id);
  let created = 0;
  const rows: (typeof schema.transactions.$inferInsert)[] = [];
  for (const r of parsed.data) {
    let customerId = r.customerId && known.some((c) => c.id === r.customerId) ? r.customerId : undefined;
    if (!customerId) {
      const existing = known.find((c) => normalizeName(c.name) === normalizeName(r.name) || phoneticScore(c.name, r.name) >= 0.88);
      if (existing) customerId = existing.id;
      else {
        const [c] = await db.insert(schema.customers).values({ shopId: shop.id, name: r.name, shareToken: newToken() }).returning({ id: schema.customers.id, name: schema.customers.name });
        known.push(c);
        customerId = c.id;
        created++;
      }
    }
    rows.push({ shopId: shop.id, customerId, type: r.type, amount: r.amount, note: r.note ? `খাতা থেকে · ${r.note}` : "খাতা থেকে", source: "manual" });
  }
  await db.insert(schema.transactions).values(rows);
  revalidateAll();
  return { ok: true, count: rows.length, created, message: "খাতায় তোলা হয়েছে" };
}
