// Creates (or resets) the demo shop used by judges and the "ডেমো দেখুন" button.
// Deterministic pseudo-random data so the demo always tells the same story.
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

export const DEMO_PHONE = "01700000000";
export const DEMO_PASSWORD = "demo1234";

type DB = PostgresJsDatabase<typeof schema>;

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

// profile: how the customer behaves
// payOn: pays in a recognisable rhythm, so the "best day to ask" hint has something to find.
const PEOPLE: { name: string; phone: string; note?: string; profile: "good" | "slow" | "bad" | "new" | "cleared"; payOn?: "monthStart" | "haatDay" }[] = [
  { name: "করিম মিয়া", phone: "01711000001", note: "পাশের গলি, রিকশা গ্যারেজ", profile: "good" },
  { name: "রহিমা বেগম", phone: "01811000002", note: "মাসের শুরুতে বেতন পান", profile: "good", payOn: "monthStart" },
  { name: "জামাল উদ্দিন", phone: "01911000003", note: "মাসের ১০ তারিখে বেতন পান", profile: "slow" },
  { name: "সুমন আহমেদ", phone: "01611000004", profile: "bad" },
  { name: "নাসরিন আক্তার", phone: "01511000005", profile: "good" },
  { name: "হাসান আলী", phone: "01311000006", note: "চায়ের দোকান", profile: "slow" },
  { name: "শফিক ভাই", phone: "01711000007", profile: "bad" },
  { name: "মিনা রানী", phone: "01811000008", profile: "cleared" },
  { name: "বাবুল হোসেন", phone: "01911000009", note: "হাটের দিনে টাকা দেন", profile: "good", payOn: "haatDay" },
  { name: "রুবিনা ইয়াসমিন", phone: "01711000010", profile: "slow" },
  { name: "আনোয়ার চাচা", phone: "01611000011", profile: "good" },
  { name: "তানভীর", phone: "01511000012", profile: "new" },
];

const ITEMS = ["চাল ৫ কেজি", "ডাল, তেল", "চিনি ২ কেজি", "সাবান, ডিটারজেন্ট", "আটা, ডিম", "মাসের বাজার", "দুধ, বিস্কুট", "পেঁয়াজ, আলু", "সয়াবিন তেল ২ লিটার", "চা পাতা, চিনি"];

export async function seedDemo(db: DB) {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const existing = await db.select().from(schema.shops).where(eq(schema.shops.phone, DEMO_PHONE)).limit(1);
  let shopId: string;
  if (existing[0]) {
    shopId = existing[0].id;
    await db.delete(schema.customers).where(eq(schema.customers.shopId, shopId)); // cascades transactions & reminders
    await db.update(schema.shops).set({ name: "রহমান জেনারেল স্টোর", ownerName: "আব্দুর রহমান", passwordHash, bkashNumber: "01700000000", isDemo: true }).where(eq(schema.shops.id, shopId));
  } else {
    const [shop] = await db
      .insert(schema.shops)
      .values({ name: "রহমান জেনারেল স্টোর", ownerName: "আব্দুর রহমান", phone: DEMO_PHONE, passwordHash, bkashNumber: "01700000000", isDemo: true })
      .returning();
    shopId = shop.id;
  }

  const rand = rng(42);
  const now = Date.now();
  const DAY = 86_400_000;
  // A shop-hours timestamp (8 AM–9 PM Dhaka) `daysAgo` days back, never in the future.
  const OFFSET = 6 * 3600_000;
  const todayStartDhaka = Math.floor((now + OFFSET) / DAY) * DAY - OFFSET;
  const shopTime = (daysAgo: number) => {
    const t = todayStartDhaka - Math.floor(daysAgo) * DAY + (8 + rand() * 13) * 3600_000;
    return new Date(Math.min(t, now - 5 * 60_000));
  };
  const txRows: (typeof schema.transactions.$inferInsert)[] = [];
  // The demo resets every night, so the "haat day" is today's weekday: the
  // dashboard then always has someone it is a good day to ask.
  const dhakaDate = (daysAgo: number) => new Date(todayStartDhaka - daysAgo * DAY + OFFSET);
  const todayWeekday = dhakaDate(0).getUTCDay();
  const snap = (daysAgo: number, payOn: "monthStart" | "haatDay") => {
    for (let d = Math.floor(daysAgo); d > 0; d--) {
      const date = dhakaDate(d);
      if (payOn === "monthStart" ? date.getUTCDate() <= 6 : date.getUTCDay() === todayWeekday) return d;
    }
    return 0;
  };

  const autoRows: (typeof schema.reminders.$inferInsert)[] = [];
  const claimCustomer: string[] = [];
  for (const [idx, p] of PEOPLE.entries()) {
    const startDaysAgo = p.profile === "new" ? 2 : 100 + Math.floor(rand() * 20);
    const [c] = await db
      .insert(schema.customers)
      .values({
        shopId,
        name: p.name,
        phone: p.phone,
        note: p.note ?? null,
        shareToken: idx === 0 ? "demo-karim" : randomBytes(9).toString("base64url"),
        // Auto reminders on for the customers who need nudging, so the feature has history.
        autoRemind: p.profile === "slow" || p.profile === "bad" || p.payOn === "monthStart",
        autoEveryDays: p.profile === "bad" ? 7 : 15,
        createdAt: shopTime(startDaysAgo + 1),
      })
      .returning();
    claimCustomer[idx] = c.id;

    let day = startDaysAgo;
    let open = 0;
    while (day > 0) {
      const amount = Math.round((150 + rand() * 900) / 10) * 10;
      const at = shopTime(day);
      txRows.push({ shopId, customerId: c.id, type: "credit", amount, note: ITEMS[Math.floor(rand() * ITEMS.length)], source: rand() > 0.5 ? "voice" : "manual", createdAt: at });
      open += amount;
      const gap = p.profile === "good" ? 6 : p.profile === "slow" ? 9 : 12;
      // payments
      const payChance = { good: 0.75, slow: 0.4, bad: day > 80 ? 0.25 : 0, new: 0, cleared: 0.8 }[p.profile];
      if (rand() < payChance && open > 0) {
        const delay = p.profile === "good" ? 3 + Math.floor(rand() * 5) : 10 + Math.floor(rand() * 15);
        const payDay = p.payOn ? snap(day - delay, p.payOn) : day - delay;
        if (payDay <= 0.3) {
          day -= (p.profile === "good" ? 6 : p.profile === "slow" ? 9 : 12) + Math.floor(rand() * 6);
          continue;
        }
        const payAmount = p.profile === "good" || p.profile === "cleared" ? open : Math.round((open * (0.3 + rand() * 0.4)) / 10) * 10;
        txRows.push({ shopId, customerId: c.id, type: "payment", amount: payAmount, note: rand() > 0.5 ? "বিকাশে" : "নগদ", source: "manual", createdAt: shopTime(payDay) });
        open -= payAmount;
      }
      day -= gap + Math.floor(rand() * 6);
    }
    if ((p.profile === "slow" || p.profile === "bad") && open > 0) {
      for (const daysAgo of p.profile === "bad" ? [15, 8, 1] : [17, 2])
        autoRows.push({ shopId, customerId: c.id, channel: "whatsapp", amount: open, auto: true, status: "simulated", createdAt: shopTime(daysAgo) });
    }
    if (p.profile === "cleared" && open > 0) {
      txRows.push({ shopId, customerId: c.id, type: "payment", amount: open, note: "সব শোধ", source: "manual", createdAt: shopTime(1) });
    }
  }
  // Make sure payments never exceed the time-ordered balance by sorting (not required, but nicer)
  txRows.sort((a, b) => (a.createdAt as Date).getTime() - (b.createdAt as Date).getTime());
  for (let i = 0; i < txRows.length; i += 200) await db.insert(schema.transactions).values(txRows.slice(i, i + 200));
  if (autoRows.length) await db.insert(schema.reminders).values(autoRows);
  // One customer has reported a bKash payment from their statement page, waiting for the owner.
  const jamal = PEOPLE.findIndex((p) => p.name === "জামাল উদ্দিন");
  if (jamal >= 0 && claimCustomer[jamal]) {
    await db.insert(schema.paymentClaims).values({ shopId, customerId: claimCustomer[jamal], amount: 500, method: "bkash", trxId: "BK7Q4M2Z9X", note: "বাকি থেকে ৫০০ পাঠালাম", createdAt: new Date(now - 2 * 3_600_000) });
  }
  return { shopId, customers: PEOPLE.length, transactions: txRows.length };
}
