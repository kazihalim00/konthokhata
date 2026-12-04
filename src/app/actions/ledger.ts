"use server";

import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireShop } from "@/lib/dal";
import { normalizeBdPhone } from "@/lib/phone";
import { parseBanglaNumber } from "@/lib/bangla";
import { matchCustomers, parseEntry, type ParsedEntry } from "@/lib/parser";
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

export interface VoiceParseResult {
  parsed: ParsedEntry;
  matches: { id: string; name: string; score: number }[];
}

export async function parseVoiceEntry(text: string): Promise<VoiceParseResult> {
  const shop = await requireShop();
  const parsed = parseEntry(text.slice(0, 300));
  const customers = await listCustomerNames(shop.id);
  const matches = parsed.name ? matchCustomers(parsed.name, customers, 4).map((m) => ({ id: m.customer.id, name: m.customer.name, score: m.score })) : [];
  return { parsed, matches };
}

const voiceCommitSchema = z.object({
  customerId: z.string().uuid().optional(),
  newCustomerName: z.string().trim().min(1).max(60).optional(),
  type: z.enum(["credit", "payment"]),
  amount: z.number().int().positive().max(10_000_000),
  note: z.string().trim().max(200).nullable().optional(),
});

export async function commitVoiceEntry(input: z.input<typeof voiceCommitSchema>): Promise<ActionResult> {
  const shop = await requireShop();
  const parsed = voiceCommitSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "তথ্য অসম্পূর্ণ" };
  let customerId = parsed.data.customerId;
  if (!customerId) {
    if (!parsed.data.newCustomerName) return { ok: false, error: "কাস্টমার বেছে নিন" };
    const [c] = await db
      .insert(schema.customers)
      .values({ shopId: shop.id, name: parsed.data.newCustomerName, shareToken: newToken() })
      .returning({ id: schema.customers.id });
    customerId = c.id;
  } else if (!(await assertCustomer(shop.id, customerId))) return { ok: false, error: "কাস্টমার পাওয়া যায়নি" };

  const [t] = await db
    .insert(schema.transactions)
    .values({ shopId: shop.id, customerId, type: parsed.data.type, amount: parsed.data.amount, note: parsed.data.note ?? null, source: "voice" })
    .returning({ id: schema.transactions.id });
  revalidateAll(customerId);
  return { ok: true, id: customerId, message: t.id };
}

// ---------- reminders & settings ----------

export async function logReminder(customerId: string, channel: "whatsapp" | "sms", amount: number) {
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
