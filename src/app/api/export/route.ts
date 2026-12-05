import { optionalShop } from "@/lib/dal";
import { getCustomerRows } from "@/lib/queries";
import { db, schema } from "@/db";
import { asc, eq } from "drizzle-orm";
import { getPrefs } from "@/lib/i18n-server";

// Backup of the whole ledger as CSV (opens in Excel / Google Sheets).
// UTF-8 BOM so Excel shows Bangla correctly.
const esc = (v: unknown) => {
  const s = v === null || v === undefined ? "" : String(v);
  // also neutralise spreadsheet formulas (=, +, -, @) in user text
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
const row = (cells: unknown[]) => cells.map(esc).join(",");
const dhaka = (d: Date) => new Date(d.getTime() + 6 * 3600_000).toISOString().replace("T", " ").slice(0, 16);

export async function GET(req: Request) {
  const shop = await optionalShop();
  if (!shop) return new Response("Unauthorized", { status: 401 });
  const { L } = await getPrefs();
  const kind = new URL(req.url).searchParams.get("type") === "customers" ? "customers" : "transactions";
  let lines: string[];
  if (kind === "customers") {
    const rows = await getCustomerRows(shop.id);
    lines = [
      row([L("নাম", "Name"), L("মোবাইল", "Mobile"), L("মোট বাকি (টাকা)", "Balance due (taka)"), L("ভরসা স্কোর", "Trust score"), L("শেষ লেনদেন", "Last activity"), L("নোট", "Note")]),
      ...rows.map((r) => row([r.name, r.phone, r.balance, r.risk.level === "new" ? "" : r.risk.score, r.lastActivity ? dhaka(r.lastActivity) : "", r.note])),
    ];
  } else {
    const txns = await db
      .select({
        createdAt: schema.transactions.createdAt,
        type: schema.transactions.type,
        amount: schema.transactions.amount,
        note: schema.transactions.note,
        source: schema.transactions.source,
        name: schema.customers.name,
        phone: schema.customers.phone,
      })
      .from(schema.transactions)
      .innerJoin(schema.customers, eq(schema.customers.id, schema.transactions.customerId))
      .where(eq(schema.transactions.shopId, shop.id))
      .orderBy(asc(schema.transactions.createdAt));
    lines = [
      row([L("তারিখ ও সময় (ঢাকা)", "Date & time (Dhaka)"), L("কাস্টমার", "Customer"), L("মোবাইল", "Mobile"), L("ধরন", "Type"), L("টাকা", "Amount (taka)"), L("নোট", "Note"), L("কীভাবে লেখা", "Entered by")]),
      ...txns.map((t) =>
        row([dhaka(t.createdAt), t.name, t.phone, t.type === "credit" ? L("বাকি", "Credit") : L("জমা", "Payment"), t.amount, t.note, t.source === "voice" ? L("ভয়েস", "Voice") : L("হাতে", "Manual")]),
      ),
    ];
  }
  const date = dhaka(new Date()).slice(0, 10);
  return new Response("﻿" + lines.join("\r\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="konthokhata-${kind}-${date}.csv"`,
      "cache-control": "no-store",
    },
  });
}
