import { pgTable, uuid, text, integer, timestamp, boolean, index, check } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const shops = pgTable("shops", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  ownerName: text("owner_name").notNull(),
  phone: text("phone").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  bkashNumber: text("bkash_number"),
  isDemo: boolean("is_demo").notNull().default(false),
  // Owner's own Android phone as an SMS sender (SMS Gateway for Android app, cloud mode).
  // Password is stored encrypted (AES-GCM, key derived from SESSION_SECRET).
  smsGatewayUser: text("sms_gateway_user"),
  smsGatewayPassEnc: text("sms_gateway_pass_enc"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const customers = pgTable(
  "customers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    shopId: uuid("shop_id").notNull().references(() => shops.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    phone: text("phone"),
    note: text("note"),
    shareToken: text("share_token").notNull().unique(),
    // Auto reminders: sent by the daily cron when a due is old enough.
    autoRemind: boolean("auto_remind").notNull().default(false),
    autoEveryDays: integer("auto_every_days").notNull().default(7),
    // Set when the customer opts in via the Telegram bot (t.me/<bot>?start=<shareToken>).
    telegramChatId: text("telegram_chat_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("customers_shop_idx").on(t.shopId)],
);

export const transactions = pgTable(
  "transactions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    shopId: uuid("shop_id").notNull().references(() => shops.id, { onDelete: "cascade" }),
    customerId: uuid("customer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
    type: text("type", { enum: ["credit", "payment"] }).notNull(),
    amount: integer("amount").notNull(),
    note: text("note"),
    source: text("source", { enum: ["manual", "voice"] }).notNull().default("manual"),
    clientRef: text("client_ref").unique(), // idempotency key for entries queued offline
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("txn_shop_idx").on(t.shopId, t.createdAt),
    index("txn_customer_idx").on(t.customerId, t.createdAt),
    check("amount_positive", sql`${t.amount} > 0`),
  ],
);

export const reminders = pgTable("reminders", {
  id: uuid("id").primaryKey().defaultRandom(),
  shopId: uuid("shop_id").notNull().references(() => shops.id, { onDelete: "cascade" }),
  customerId: uuid("customer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
  channel: text("channel", { enum: ["whatsapp", "sms", "telegram"] }).notNull(),
  amount: integer("amount").notNull(),
  auto: boolean("auto").notNull().default(false),
  // sent | failed | simulated (demo shop) | manual (owner tapped a wa.me/sms link)
  status: text("status", { enum: ["sent", "failed", "simulated", "manual"] }).notNull().default("manual"),
  error: text("error"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// A customer says "I paid" from their statement page (e.g. bKash Send Money with a TrxID).
// Nothing changes in the ledger until the shop owner confirms it.
export const paymentClaims = pgTable(
  "payment_claims",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    shopId: uuid("shop_id").notNull().references(() => shops.id, { onDelete: "cascade" }),
    customerId: uuid("customer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
    amount: integer("amount").notNull(),
    method: text("method", { enum: ["bkash", "nagad", "rocket", "cash", "other"] }).notNull(),
    trxId: text("trx_id"),
    note: text("note"),
    status: text("status", { enum: ["pending", "confirmed", "rejected"] }).notNull().default("pending"),
    transactionId: uuid("transaction_id").references(() => transactions.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (t) => [index("claims_shop_idx").on(t.shopId, t.status), index("claims_customer_idx").on(t.customerId), check("claim_amount_positive", sql`${t.amount} > 0`)],
);

export type Shop = typeof shops.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type Transaction = typeof transactions.$inferSelect;
