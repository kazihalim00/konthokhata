import type { Metadata } from "next";
import Link from "next/link";
import { requireShop } from "@/lib/dal";
import { getCustomerRows } from "@/lib/queries";
import { CustomerList } from "@/components/customer-list";
import { getPrefs } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const { L } = await getPrefs();
  return { title: L("কাস্টমার", "Customers") };
}

export default async function CustomersPage() {
  const shop = await requireShop();
  const rows = await getCustomerRows(shop.id);
  const { L } = await getPrefs();
  const data = rows.map((r) => ({
    id: r.id,
    name: r.name,
    phone: r.phone,
    balance: r.balance,
    level: r.risk.level,
    lastActivity: r.lastActivity?.toISOString() ?? null,
  }));
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{L("কাস্টমার", "Customers")}</h1>
        <div className="flex gap-2">
          <Link href="/app/import" className="btn-outline min-h-11 px-3" aria-label={L("খাতার ছবি থেকে তুলুন", "Import from a khata photo")}>📷 {L("খাতা থেকে", "From khata")}</Link>
          <Link href="/app/customers/new" className="btn-primary min-h-11 px-4">{L("+ নতুন", "+ New")}</Link>
        </div>
      </div>
      <CustomerList customers={data} />
    </div>
  );
}
