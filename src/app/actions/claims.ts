"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { requireShop } from "@/lib/dal";
import { getPrefs } from "@/lib/i18n-server";
import { parseBanglaNumber } from "@/lib/bangla";
import { claimNote, isClaimMethod, MAX_CLAIM_AMOUNT, MAX_PENDING_PER_CUSTOMER, needsTrxId, normalizeTrxId } from "@/lib/claim";

export type ClaimResult = { ok: true; message: string } | { ok: false; error: string } | undefined;

/**
 * Public: a customer reports a payment from their statement page (/k/<token>).
 * The share token is the only credential, so this never changes the ledger;
 * it only queues a claim that the shop owner confirms or rejects.
 */
export async function claimPayment(token: string, _prev: ClaimResult, formData: FormData): Promise<ClaimResult> {
  const { L } = await getPrefs();
  if (!/^[A-Za-z0-9_-]{6,40}$/.test(token)) return { ok: false, error: L("লিংকটা ঠিক নেই", "This link is not valid") };
  const [c] = await db
    .select({ id: schema.customers.id, shopId: schema.customers.shopId })
    .from(schema.customers)
    .where(eq(schema.customers.shareToken, token))
    .limit(1);
  if (!c) return { ok: false, error: L("লিংকটা ঠিক নেই", "This link is not valid") };

  const amount = parseBanglaNumber(String(formData.get("amount") ?? ""));
  if (!amount || amount < 1 || amount > MAX_CLAIM_AMOUNT) return { ok: false, error: L("কত টাকা দিয়েছেন লিখুন", "Enter how much you paid") };
  const method = String(formData.get("method") ?? "");
  if (!isClaimMethod(method)) return { ok: false, error: L("কীভাবে দিয়েছেন বেছে নিন", "Choose how you paid") };
  const rawTrx = String(formData.get("trxId") ?? "").trim();
  const trxId = normalizeTrxId(rawTrx);
  if (needsTrxId(method) && !trxId) return { ok: false, error: L("সঠিক TrxID দিন (মেসেজে যে কোডটা এসেছে)", "Enter the TrxID from your payment SMS") };
  if (rawTrx && !trxId) return { ok: false, error: L("TrxID ঠিক নেই", "That TrxID doesn't look right") };
  const note = String(formData.get("note") ?? "").trim().slice(0, 120) || null;

  const pending = await db
    .select({ id: schema.paymentClaims.id, trxId: schema.paymentClaims.trxId })
    .from(schema.paymentClaims)
    .where(and(eq(schema.paymentClaims.customerId, c.id), eq(schema.paymentClaims.status, "pending")));
  if (pending.length >= MAX_PENDING_PER_CUSTOMER)
    return { ok: false, error: L("আগের জানানোগুলো দোকানদার এখনো দেখেননি। একটু পরে আবার চেষ্টা করুন।", "The shop hasn't checked your earlier messages yet. Please try later.") };
  if (trxId) {
    const [dup] = await db
      .select({ id: schema.paymentClaims.id })
      .from(schema.paymentClaims)
      .where(and(eq(schema.paymentClaims.shopId, c.shopId), eq(schema.paymentClaims.trxId, trxId), inArray(schema.paymentClaims.status, ["pending", "confirmed"])))
      .limit(1);
    if (dup) return { ok: false, error: L("এই TrxID আগেই জানানো হয়েছে।", "This TrxID was already sent.") };
  }

  await db.insert(schema.paymentClaims).values({ shopId: c.shopId, customerId: c.id, amount: Math.round(amount), method, trxId, note });
  revalidatePath(`/k/${token}`);
  revalidatePath("/app", "layout");
  return { ok: true, message: L("ধন্যবাদ! দোকানদার মিলিয়ে দেখে খাতায় তুলে নেবেন।", "Thank you! The shop will check it and update your account.") };
}

async function loadPending(shopId: string, id: string) {
  const [claim] = await db
    .select()
    .from(schema.paymentClaims)
    .where(and(eq(schema.paymentClaims.id, id), eq(schema.paymentClaims.shopId, shopId)))
    .limit(1);
  return claim && claim.status === "pending" ? claim : null;
}

/** Owner: the money arrived, so write it into the ledger as a payment. */
export async function confirmClaim(id: string): Promise<{ ok: boolean; error?: string }> {
  const shop = await requireShop();
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, error: "পাওয়া যায়নি" };
  const claim = await loadPending(shop.id, id);
  if (!claim) return { ok: false, error: "আগেই দেখা হয়ে গেছে" };
  await db.transaction(async (tx) => {
    const [t] = await tx
      .insert(schema.transactions)
      .values({
        shopId: shop.id,
        customerId: claim.customerId,
        type: "payment",
        amount: claim.amount,
        note: claimNote(claim.method, claim.trxId),
        source: "manual",
        clientRef: `claim:${claim.id}`,
      })
      .onConflictDoNothing()
      .returning({ id: schema.transactions.id });
    await tx
      .update(schema.paymentClaims)
      .set({ status: "confirmed", resolvedAt: new Date(), transactionId: t?.id ?? null })
      .where(and(eq(schema.paymentClaims.id, claim.id), eq(schema.paymentClaims.status, "pending")));
  });
  revalidatePath("/app", "layout");
  revalidatePath(`/app/customers/${claim.customerId}`);
  return { ok: true };
}

/** Owner: the money did not arrive (wrong TrxID, not received). */
export async function rejectClaim(id: string): Promise<{ ok: boolean; error?: string }> {
  const shop = await requireShop();
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, error: "পাওয়া যায়নি" };
  const claim = await loadPending(shop.id, id);
  if (!claim) return { ok: false, error: "আগেই দেখা হয়ে গেছে" };
  await db
    .update(schema.paymentClaims)
    .set({ status: "rejected", resolvedAt: new Date() })
    .where(and(eq(schema.paymentClaims.id, claim.id), eq(schema.paymentClaims.status, "pending")));
  revalidatePath("/app", "layout");
  return { ok: true };
}
