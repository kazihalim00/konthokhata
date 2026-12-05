import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { formatTaka } from "@/lib/bangla";
import { sendTelegram, webhookSecret } from "@/lib/notify";

// Telegram bot webhook. A customer taps "Telegram-এ নোটিফিকেশন নিন" on their
// statement page, which opens t.me/<bot>?start=<shareToken>; we link that chat.
export async function POST(request: Request) {
  if (request.headers.get("x-telegram-bot-api-secret-token") !== webhookSecret()) {
    return new Response("Unauthorized", { status: 401 });
  }
  const update = (await request.json().catch(() => null)) as {
    message?: { chat?: { id?: number }; text?: string };
  } | null;
  const chatId = update?.message?.chat?.id;
  const text = update?.message?.text?.trim() ?? "";
  if (!chatId) return Response.json({ ok: true });
  const chat = String(chatId);

  if (text.startsWith("/start")) {
    const token = text.split(/\s+/)[1]?.replace(/[^A-Za-z0-9_-]/g, "");
    if (!token) {
      await sendTelegram(chat, "আসসালামু আলাইকুম! কণ্ঠখাতা থেকে বাকির নোটিফিকেশন পেতে দোকানের দেওয়া হিসাবের লিংক থেকে \"Telegram\" বোতামে চাপ দিন।");
      return Response.json({ ok: true });
    }
    const [c] = await db
      .select({ id: schema.customers.id, name: schema.customers.name, shopName: schema.shops.name })
      .from(schema.customers)
      .innerJoin(schema.shops, eq(schema.shops.id, schema.customers.shopId))
      .where(eq(schema.customers.shareToken, token))
      .limit(1);
    if (!c) {
      await sendTelegram(chat, "দুঃখিত, এই লিংকটা আর কাজ করছে না। দোকান থেকে নতুন লিংক নিন।");
      return Response.json({ ok: true });
    }
    await db.update(schema.customers).set({ telegramChatId: chat }).where(eq(schema.customers.id, c.id));
    const txns = await db
      .select({ type: schema.transactions.type, amount: schema.transactions.amount })
      .from(schema.transactions)
      .where(eq(schema.transactions.customerId, c.id));
    const balance = txns.reduce((s, t) => s + (t.type === "credit" ? t.amount : -t.amount), 0);
    await sendTelegram(
      chat,
      `✅ ${c.name}, আপনি ${c.shopName}-এর হিসাবের নোটিফিকেশন চালু করেছেন।\nএখনকার বাকি: ${formatTaka(Math.max(0, balance))}\n\nবন্ধ করতে চাইলে /stop লিখুন।`,
    );
    return Response.json({ ok: true });
  }

  if (text.startsWith("/stop")) {
    await db.update(schema.customers).set({ telegramChatId: null }).where(eq(schema.customers.telegramChatId, chat));
    await sendTelegram(chat, "নোটিফিকেশন বন্ধ করা হয়েছে। আবার চালু করতে হিসাবের লিংকের Telegram বোতামে চাপ দিন।");
    return Response.json({ ok: true });
  }

  await sendTelegram(chat, "এই বট শুধু বাকির নোটিফিকেশন পাঠায়। বন্ধ করতে /stop লিখুন।");
  return Response.json({ ok: true });
}
