"use server";

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { createSession, deleteSession } from "@/lib/session";
import { normalizeBdPhone } from "@/lib/phone";
import { DEMO_PHONE } from "@/db/seed-demo";

export type FormState = { error?: string; fieldErrors?: Record<string, string> } | undefined;

const signupSchema = z.object({
  shopName: z.string().trim().min(2, "দোকানের নাম দিন"),
  ownerName: z.string().trim().min(2, "আপনার নাম দিন"),
  phone: z.string().transform((v, ctx) => {
    const p = normalizeBdPhone(v);
    if (!p) ctx.addIssue({ code: "custom", message: "সঠিক মোবাইল নম্বর দিন (০১XXXXXXXXX)" });
    return p ?? "";
  }),
  password: z.string().min(6, "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে"),
});

function fieldErrors(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const issue of error.issues) out[String(issue.path[0])] ??= issue.message;
  return out;
}

export async function signup(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = signupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const { shopName, ownerName, phone, password } = parsed.data;
  const exists = await db.select({ id: schema.shops.id }).from(schema.shops).where(eq(schema.shops.phone, phone)).limit(1);
  if (exists.length) return { fieldErrors: { phone: "এই নম্বরে আগেই অ্যাকাউন্ট আছে, লগইন করুন" } };
  const [shop] = await db
    .insert(schema.shops)
    .values({ name: shopName, ownerName, phone, bkashNumber: phone, passwordHash: await bcrypt.hash(password, 10) })
    .returning({ id: schema.shops.id });
  await createSession(shop.id);
  redirect("/app?welcome=1");
}

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const phone = normalizeBdPhone(String(formData.get("phone") ?? ""));
  const password = String(formData.get("password") ?? "");
  if (!phone) return { fieldErrors: { phone: "সঠিক মোবাইল নম্বর দিন" } };
  const [shop] = await db.select().from(schema.shops).where(eq(schema.shops.phone, phone)).limit(1);
  if (!shop || !(await bcrypt.compare(password, shop.passwordHash))) return { error: "মোবাইল নম্বর বা পাসওয়ার্ড ভুল" };
  await createSession(shop.id);
  redirect("/app");
}

/** One-click demo login for judges / visitors. */
export async function demoLogin() {
  const [shop] = await db.select().from(schema.shops).where(eq(schema.shops.phone, DEMO_PHONE)).limit(1);
  if (!shop) redirect("/login?demo=missing");
  await createSession(shop.id);
  redirect("/app");
}

export async function logout() {
  await deleteSession();
  redirect("/");
}
